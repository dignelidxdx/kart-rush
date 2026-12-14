//go:build lambda

package main

import (
	"context"
	"encoding/json"
	"errors"
	"log"
	"net/http"
	"net/http/httptest"
	"os"
	"strconv"

	"github.com/aws/aws-lambda-go/lambda"
	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb/types"
	"github.com/awslabs/aws-lambda-go-api-proxy/httpadapter"
)

// Byte slices serialize to base64, keeping ten maximum-length runs below 250 KB.
type storedRun struct {
	Result result
	Masks  []byte
}

type cloud struct {
	db    *dynamodb.Client
	table *string
}

func (c cloud) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if err := c.handle(w, r); err != nil {
		var conflict *types.ConditionalCheckFailedException
		if errors.As(err, &conflict) {
			http.Error(w, "Standings changed. Retry the submission.", 409)
			return
		}
		log.Printf("Leaderboard storage failed: %T", err)
		http.Error(w, "Leaderboard unavailable", 503)
	}
}

func (c cloud) handle(w http.ResponseWriter, r *http.Request) error {
	item := map[string]types.AttributeValue{"Course": &types.AttributeValueMemberS{Value: "orbit-v1"}}
	out, err := c.db.GetItem(r.Context(), &dynamodb.GetItemInput{TableName: c.table, Key: item, ConsistentRead: aws.Bool(true)})
	if err != nil {
		return err
	}
	b := new(leaderboard)
	var version int64
	if len(out.Item) > 0 {
		v, ok := out.Item["Revision"].(*types.AttributeValueMemberN)
		payload, valid := out.Item["Runs"].(*types.AttributeValueMemberB)
		if !ok || !valid {
			return errors.New("invalid leaderboard")
		}
		version, err = strconv.ParseInt(v.Value, 10, 64)
		if err != nil {
			return err
		}
		var runs []storedRun
		if err = json.Unmarshal(payload.Value, &runs); err != nil {
			return err
		}
		for _, row := range runs {
			inputs := make([]int, len(row.Masks))
			for i, m := range row.Masks {
				inputs[i] = int(m)
			}
			b.rows = append(b.rows, entry{row.Result, recording{row.Result.Alias, inputs}})
		}
	}
	if r.Method != http.MethodPost {
		routes(b).ServeHTTP(w, r)
		return nil
	}
	// Buffer the HTTP result until the conditional write commits.
	response := httptest.NewRecorder()
	routes(b).ServeHTTP(response, r)
	if response.Code == http.StatusOK {
		runs := make([]storedRun, len(b.rows))
		for i, row := range b.rows {
			masks := make([]byte, len(row.run.Inputs))
			for j, m := range row.run.Inputs {
				masks[j] = byte(m)
			}
			runs[i] = storedRun{row.result, masks}
		}
		data, err := json.Marshal(runs)
		if err != nil {
			return err
		}
		item["Runs"] = &types.AttributeValueMemberB{Value: data}
		item["Revision"] = &types.AttributeValueMemberN{Value: strconv.FormatInt(version+1, 10)}
		_, err = c.db.PutItem(r.Context(), &dynamodb.PutItemInput{
			TableName: c.table, Item: item,
			ConditionExpression:       aws.String("attribute_not_exists(Course) OR Revision = :previous"),
			ExpressionAttributeValues: map[string]types.AttributeValue{":previous": &types.AttributeValueMemberN{Value: strconv.FormatInt(version, 10)}},
		})
		if err != nil {
			return err
		}
	}
	for k, v := range response.Header() {
		w.Header()[k] = v
	}
	w.WriteHeader(response.Code)
	_, err = w.Write(response.Body.Bytes())
	return err
}

func main() {
	cfg, err := config.LoadDefaultConfig(context.Background())
	if err != nil {
		log.Fatal(err)
	}
	handler := cloud{dynamodb.NewFromConfig(cfg), aws.String(os.Getenv("TABLE_NAME"))}
	lambda.Start(httpadapter.NewV2(handler).ProxyWithContext)
}
