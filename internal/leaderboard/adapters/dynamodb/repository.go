package dynamodb

import (
	"context"
	"encoding/json"
	"errors"
	"strconv"

	"kart-rush/internal/leaderboard/domain"
	"kart-rush/internal/leaderboard/ports"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb/types"
)

type Client interface {
	GetItem(context.Context, *dynamodb.GetItemInput, ...func(*dynamodb.Options)) (*dynamodb.GetItemOutput, error)
	PutItem(context.Context, *dynamodb.PutItemInput, ...func(*dynamodb.Options)) (*dynamodb.PutItemOutput, error)
}

type storedRun struct {
	Result domain.Result
	Masks  []byte
}

type Repository struct {
	db    Client
	table string
}

func NewRepository(db Client, table string) *Repository {
	return &Repository{db: db, table: table}
}

func (r *Repository) List(ctx context.Context) ([]domain.Result, error) {
	standings, _, err := r.load(ctx)
	if err != nil {
		return nil, err
	}
	return standings.Results(), nil
}

func (r *Repository) Replay(ctx context.Context, id string) (domain.Recording, bool, error) {
	standings, _, err := r.load(ctx)
	if err != nil {
		return domain.Recording{}, false, err
	}
	run, found := standings.Replay(id)
	return run, found, nil
}

func (r *Repository) Save(ctx context.Context, entry domain.Entry) error {
	standings, revision, err := r.load(ctx)
	if err != nil {
		return err
	}
	standings.Add(entry)

	runs := make([]storedRun, 0, len(standings.Entries()))
	for _, row := range standings.Entries() {
		masks := make([]byte, len(row.Run.Inputs))
		for i, mask := range row.Run.Inputs {
			masks[i] = byte(mask)
		}
		runs = append(runs, storedRun{Result: row.Result, Masks: masks})
	}
	payload, err := json.Marshal(runs)
	if err != nil {
		return err
	}
	item := map[string]types.AttributeValue{
		"Course":   &types.AttributeValueMemberS{Value: "orbit-v1"},
		"Runs":     &types.AttributeValueMemberB{Value: payload},
		"Revision": &types.AttributeValueMemberN{Value: strconv.FormatInt(revision+1, 10)},
	}
	_, err = r.db.PutItem(ctx, &dynamodb.PutItemInput{
		TableName: aws.String(r.table),
		Item:      item,
		ConditionExpression: aws.String(
			"attribute_not_exists(Course) OR Revision = :previous",
		),
		ExpressionAttributeValues: map[string]types.AttributeValue{
			":previous": &types.AttributeValueMemberN{Value: strconv.FormatInt(revision, 10)},
		},
	})
	var conflict *types.ConditionalCheckFailedException
	if errors.As(err, &conflict) {
		return ports.ErrConflict
	}
	return err
}

func (r *Repository) load(ctx context.Context) (*domain.Standings, int64, error) {
	key := map[string]types.AttributeValue{
		"Course": &types.AttributeValueMemberS{Value: "orbit-v1"},
	}
	out, err := r.db.GetItem(ctx, &dynamodb.GetItemInput{
		TableName:      aws.String(r.table),
		Key:            key,
		ConsistentRead: aws.Bool(true),
	})
	if err != nil {
		return nil, 0, err
	}
	if len(out.Item) == 0 {
		return domain.NewStandings(nil), 0, nil
	}
	revisionValue, ok := out.Item["Revision"].(*types.AttributeValueMemberN)
	payload, valid := out.Item["Runs"].(*types.AttributeValueMemberB)
	if !ok || !valid {
		return nil, 0, errors.New("invalid leaderboard snapshot")
	}
	revision, err := strconv.ParseInt(revisionValue.Value, 10, 64)
	if err != nil {
		return nil, 0, err
	}
	var runs []storedRun
	if err := json.Unmarshal(payload.Value, &runs); err != nil {
		return nil, 0, err
	}
	entries := make([]domain.Entry, 0, len(runs))
	for _, row := range runs {
		inputs := make([]int, len(row.Masks))
		for i, mask := range row.Masks {
			inputs[i] = int(mask)
		}
		entries = append(entries, domain.Entry{
			Result: row.Result,
			Run:    domain.Recording{Alias: row.Result.Alias, Inputs: inputs},
		})
	}
	return domain.NewStandings(entries), revision, nil
}
