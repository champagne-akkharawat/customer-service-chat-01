package service

import (
	"context"
	"fmt"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/aura/cs-chat/internal/pubsub"
	"github.com/aura/cs-chat/internal/repository"
)

type ConversationService struct {
	convRepo  *repository.ConversationRepo
	publisher *pubsub.Publisher
}

func NewConversationService(convRepo *repository.ConversationRepo, publisher *pubsub.Publisher) *ConversationService {
	return &ConversationService{convRepo: convRepo, publisher: publisher}
}

func (s *ConversationService) ListConversations(ctx context.Context, f domain.ConvFilters) ([]domain.ConvRow, error) {
	return s.convRepo.FindAll(ctx, f)
}

func (s *ConversationService) GetConversation(ctx context.Context, id string) (*domain.ConvRow, error) {
	return s.convRepo.FindByID(ctx, id)
}

func (s *ConversationService) TakeOwnership(ctx context.Context, convID, agentID string) (*domain.ConvRow, error) {
	conv, err := s.convRepo.FindByID(ctx, convID)
	if err != nil {
		return nil, err
	}
	if conv.OwnerAgentID != nil && *conv.OwnerAgentID != agentID {
		return nil, domain.ErrConflict
	}
	if err := s.convRepo.SetOwner(ctx, convID, &agentID, "ongoing"); err != nil {
		return nil, fmt.Errorf("set owner: %w", err)
	}
	updated, err := s.convRepo.FindByID(ctx, convID)
	if err != nil {
		return nil, err
	}
	_ = s.publisher.Publish(ctx, "events:global", map[string]any{
		"event": "conversation.updated",
		"data": map[string]any{
			"conversationId": convID,
			"changes": map[string]any{
				"status": "ongoing",
				"owner": map[string]any{
					"agentId": agentID,
				},
			},
		},
	})
	return updated, nil
}

func (s *ConversationService) ReleaseOwnership(ctx context.Context, convID, agentID string) (*domain.ConvRow, error) {
	conv, err := s.convRepo.FindByID(ctx, convID)
	if err != nil {
		return nil, err
	}
	if conv.OwnerAgentID == nil || *conv.OwnerAgentID != agentID {
		return nil, domain.ErrConflict
	}
	if err := s.convRepo.SetOwner(ctx, convID, nil, "waiting"); err != nil {
		return nil, fmt.Errorf("release owner: %w", err)
	}
	updated, err := s.convRepo.FindByID(ctx, convID)
	if err != nil {
		return nil, err
	}
	_ = s.publisher.Publish(ctx, "events:global", map[string]any{
		"event": "conversation.updated",
		"data": map[string]any{
			"conversationId": convID,
			"changes": map[string]any{
				"status": "waiting",
				"owner":  nil,
			},
		},
	})
	return updated, nil
}
