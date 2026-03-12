package main

import (
	"context"
	"log"
	"net/http"
	"os/signal"
	"syscall"

	"github.com/aws/aws-sdk-go-v2/aws"
	awsconfig "github.com/aws/aws-sdk-go-v2/config"
	"github.com/aws/aws-sdk-go-v2/credentials"
	"github.com/aws/aws-sdk-go-v2/service/sqs"
	"github.com/aura/cs-chat/internal/config"
	internaldb "github.com/aura/cs-chat/internal/db"
	"github.com/aura/cs-chat/internal/handler"
	"github.com/aura/cs-chat/internal/platform/db"
	rdb "github.com/aura/cs-chat/internal/platform/redis"
	"github.com/aura/cs-chat/internal/pubsub"
	"github.com/aura/cs-chat/internal/repository"
	"github.com/aura/cs-chat/internal/service"
	sqsworker "github.com/aura/cs-chat/internal/sqs"
	"github.com/aura/cs-chat/internal/ws"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGTERM, syscall.SIGINT)
	defer stop()

	cfg := config.Load()

	pool, err := db.New(ctx, cfg.PostgresURL)
	if err != nil {
		log.Fatalf("connect db: %v", err)
	}
	defer pool.Close()

	redisClient, err := rdb.New(cfg.RedisURL)
	if err != nil {
		log.Fatalf("connect redis: %v", err)
	}
	defer redisClient.Close()

	if err := internaldb.RunMigrations(ctx, pool); err != nil {
		log.Fatalf("run migrations: %v", err)
	}

	publisher := pubsub.New(redisClient)

	hub := ws.NewHub(redisClient)
	go hub.SubscribeGlobal(ctx)

	sqsClient, err := buildSQSClient(ctx, cfg)
	if err != nil {
		log.Fatalf("build sqs client: %v", err)
	}

	urlResult, err := sqsClient.GetQueueUrl(ctx, &sqs.GetQueueUrlInput{
		QueueName: aws.String(cfg.SQSIncomingQueue),
	})
	if err != nil {
		log.Fatalf("get queue url: %v", err)
	}

	ingestRepo := repository.NewIngestRepo(pool)
	ingestSvc := service.NewIngestService(ingestRepo, publisher)
	worker := sqsworker.NewWorker(sqsClient, aws.ToString(urlResult.QueueUrl), ingestSvc)
	go worker.Run(ctx)

	router := handler.NewRouter(pool, redisClient, publisher, hub)

	srv := &http.Server{
		Addr:    ":" + cfg.Port,
		Handler: router,
	}

	go func() {
		log.Printf("server listening on :%s", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("listen: %v", err)
		}
	}()

	<-ctx.Done()
	log.Println("shutting down...")
	srv.Shutdown(context.Background())
}

func buildSQSClient(ctx context.Context, cfg config.Config) (*sqs.Client, error) {
	awsCfg, err := awsconfig.LoadDefaultConfig(ctx,
		awsconfig.WithRegion("us-east-1"),
		awsconfig.WithCredentialsProvider(credentials.NewStaticCredentialsProvider("test", "test", "")),
	)
	if err != nil {
		return nil, err
	}
	client := sqs.NewFromConfig(awsCfg, func(o *sqs.Options) {
		if cfg.SQSEndpoint != "" {
			o.BaseEndpoint = aws.String(cfg.SQSEndpoint)
		}
	})
	return client, nil
}
