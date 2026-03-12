package sqs

import (
	"context"
	"encoding/json"
	"log"

	"github.com/aws/aws-sdk-go-v2/aws"
	"github.com/aws/aws-sdk-go-v2/service/sqs"
	"github.com/aws/aws-sdk-go-v2/service/sqs/types"
	"github.com/aura/cs-chat/internal/service"
)

// Worker polls an SQS queue and hands messages off to IngestService.
type Worker struct {
	client    *sqs.Client
	queueURL  string
	ingestSvc *service.IngestService
}

// NewWorker creates a new Worker.
func NewWorker(client *sqs.Client, queueURL string, ingestSvc *service.IngestService) *Worker {
	return &Worker{client: client, queueURL: queueURL, ingestSvc: ingestSvc}
}

// Run polls SQS in a loop until ctx is cancelled.
func (w *Worker) Run(ctx context.Context) {
	log.Println("SQS worker started")
	for {
		select {
		case <-ctx.Done():
			log.Println("SQS worker stopped")
			return
		default:
		}

		output, err := w.client.ReceiveMessage(ctx, &sqs.ReceiveMessageInput{
			QueueUrl:            aws.String(w.queueURL),
			MaxNumberOfMessages: 10,
			WaitTimeSeconds:     20,
		})
		if err != nil {
			if ctx.Err() != nil {
				return
			}
			log.Printf("sqs receive: %v", err)
			continue
		}

		for _, msg := range output.Messages {
			w.process(ctx, msg)
		}
	}
}

func (w *Worker) process(ctx context.Context, msg types.Message) {
	var payload service.IngestPayload
	if err := json.Unmarshal([]byte(aws.ToString(msg.Body)), &payload); err != nil {
		log.Printf("sqs parse: %v — deleting bad message", err)
	} else {
		w.ingestSvc.Receive(ctx, payload)
	}

	_, err := w.client.DeleteMessage(ctx, &sqs.DeleteMessageInput{
		QueueUrl:      aws.String(w.queueURL),
		ReceiptHandle: msg.ReceiptHandle,
	})
	if err != nil {
		log.Printf("sqs delete: %v", err)
	}
}
