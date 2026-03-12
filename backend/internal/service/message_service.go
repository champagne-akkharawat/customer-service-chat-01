package service

import (
	"context"
	"fmt"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/aura/cs-chat/internal/pubsub"
	"github.com/aura/cs-chat/internal/repository"
)

type MessageService struct {
	convRepo    *repository.ConversationRepo
	messageRepo *repository.MessageRepo
	agentRepo   *repository.AgentRepo
	publisher   *pubsub.Publisher
}

func NewMessageService(
	convRepo *repository.ConversationRepo,
	messageRepo *repository.MessageRepo,
	agentRepo *repository.AgentRepo,
	publisher *pubsub.Publisher,
) *MessageService {
	return &MessageService{
		convRepo:    convRepo,
		messageRepo: messageRepo,
		agentRepo:   agentRepo,
		publisher:   publisher,
	}
}

func (s *MessageService) ListMessages(ctx context.Context, convID string) ([]domain.Message, error) {
	return s.messageRepo.FindByConversation(ctx, convID)
}

func (s *MessageService) Send(ctx context.Context, convID, agentID, content string) (*domain.Message, error) {
	_, err := s.convRepo.FindByID(ctx, convID)
	if err != nil {
		return nil, err
	}
	agent, err := s.agentRepo.FindByID(ctx, agentID)
	if err != nil {
		return nil, err
	}
	msg, err := s.messageRepo.Insert(ctx, convID, &agentID, agent.FullName, agent.ShortName, content)
	if err != nil {
		return nil, fmt.Errorf("insert message: %w", err)
	}

	// Dual publish: message.new to conversation channel + conversation.updated to global
	// The message payload must match the MessageDTO / Message interface used by the frontend.
	_ = s.publisher.Publish(ctx, fmt.Sprintf("events:conversation:%s", convID), map[string]any{
		"event": "message.new",
		"data": map[string]any{
			"conversationId": convID,
			"message": map[string]any{
				"messageId":      msg.MessageID,
				"conversationId": convID,
				"sender": map[string]any{
					"type":      msg.SenderType,
					"agentId":   msg.SenderAgentID,
					"fullName":  msg.SenderName,
					"shortName": msg.SenderShortName,
				},
				"content":   msg.Content,
				"createdAt": msg.CreatedAt,
			},
		},
	})
	_ = s.publisher.Publish(ctx, "events:global", map[string]any{
		"event": "conversation.updated",
		"data": map[string]any{
			"conversationId": convID,
			"changes": map[string]any{
				"lastMessage": map[string]any{
					"preview":   content,
					"timestamp": msg.CreatedAt,
				},
			},
		},
	})
	return msg, nil
}
