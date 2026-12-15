//go:build lambda

package main

import (
	"context"
	"log"
	"os"

	"github.com/aws/aws-lambda-go/lambda"
	"github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/service/dynamodb"
	"github.com/awslabs/aws-lambda-go-api-proxy/httpadapter"

	leaderboarddynamodb "kart-rush/internal/leaderboard/adapters/dynamodb"
)

func main() {
	cfg, err := config.LoadDefaultConfig(context.Background())
	if err != nil {
		log.Fatal(err)
	}
	repository := leaderboarddynamodb.NewRepository(dynamodb.NewFromConfig(cfg), os.Getenv("TABLE_NAME"))
	lambda.Start(httpadapter.NewV2(newHandler(repository)).ProxyWithContext)
}
