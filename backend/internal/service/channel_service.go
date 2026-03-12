package service

import (
	"context"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/aura/cs-chat/internal/repository"
)

type ChannelService struct{ repo *repository.ChannelRepo }

func NewChannelService(repo *repository.ChannelRepo) *ChannelService {
	return &ChannelService{repo: repo}
}

func (s *ChannelService) ListChannels(ctx context.Context) ([]domain.Channel, error) {
	return s.repo.FindAll(ctx)
}
