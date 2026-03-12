package service

import (
	"context"
	"fmt"
	"log"
	"time"

	"github.com/aura/cs-chat/internal/pubsub"
	"github.com/aura/cs-chat/internal/repository"
)

// IngestPayload is the shape of an incoming SQS message.
type IngestPayload struct {
	CustomerID string `json:"customerId"`
	ChannelID  int    `json:"channelId"`
	Content    string `json:"content"`
}

// IngestService owns the full customer-initiated message lifecycle.
type IngestService struct {
	repo      *repository.IngestRepo
	publisher *pubsub.Publisher
}

// NewIngestService creates a new IngestService.
func NewIngestService(repo *repository.IngestRepo, publisher *pubsub.Publisher) *IngestService {
	return &IngestService{repo: repo, publisher: publisher}
}

// Receive processes an inbound customer message: persists it and publishes Redis events.
func (s *IngestService) Receive(ctx context.Context, payload IngestPayload) {
	customer, err := s.repo.FindCustomer(ctx, payload.CustomerID)
	if err != nil {
		log.Printf("ingest: customer %s not found, skipping: %v", payload.CustomerID, err)
		return
	}

	conv, isNew, err := s.repo.FindOrCreateConversation(ctx, payload.CustomerID, payload.ChannelID)
	if err != nil {
		log.Printf("ingest: find/create conversation: %v", err)
		return
	}

	msg, err := s.repo.InsertMessage(ctx, conv.ConversationID, customer.FullName, customer.ShortName, payload.Content)
	if err != nil {
		log.Printf("ingest: insert message: %v", err)
		return
	}

	if isNew {
		_ = s.publisher.Publish(ctx, "events:global", map[string]any{
			"event": "conversation.new",
			"data": map[string]any{
				"conversationId": conv.ConversationID,
				"status":         "waiting",
				"customerId":     customer.CustomerID,
				"channelId":      payload.ChannelID,
				"createdAt":      conv.CreatedAt,
			},
		})
	}

	// Always dual-publish: message.new to conversation channel + conversation.updated to global
	msgPayload := map[string]any{
		"event": "message.new",
		"data": map[string]any{
			"conversationId": conv.ConversationID,
			"message": map[string]any{
				"messageId":      msg.MessageID,
				"conversationId": conv.ConversationID,
				"sender": map[string]any{
					"type":      "customer",
					"fullName":  customer.FullName,
					"shortName": customer.ShortName,
				},
				"content":   payload.Content,
				"createdAt": msg.CreatedAt,
			},
		},
	}
	_ = s.publisher.Publish(ctx, fmt.Sprintf("events:conversation:%s", conv.ConversationID), msgPayload)
	_ = s.publisher.Publish(ctx, "events:global", map[string]any{
		"event": "conversation.updated",
		"data": map[string]any{
			"conversationId": conv.ConversationID,
			"changes": map[string]any{
				"lastMessage": map[string]any{
					"preview":   payload.Content,
					"timestamp": time.Now(),
				},
			},
		},
	})
}
