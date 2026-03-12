package service

import (
	"context"
	"time"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/aura/cs-chat/internal/repository"
	"github.com/google/uuid"
	"golang.org/x/crypto/bcrypt"
)

type AuthService struct {
	agentRepo   *repository.AgentRepo
	sessionRepo *repository.SessionRepo
}

func NewAuthService(agentRepo *repository.AgentRepo, sessionRepo *repository.SessionRepo) *AuthService {
	return &AuthService{agentRepo: agentRepo, sessionRepo: sessionRepo}
}

func (s *AuthService) Login(ctx context.Context, email, password string) (token string, agent *domain.Agent, err error) {
	a, err := s.agentRepo.FindByEmail(ctx, email)
	if err != nil {
		return "", nil, domain.ErrUnauthorized
	}
	if err := bcrypt.CompareHashAndPassword([]byte(a.PasswordHash), []byte(password)); err != nil {
		return "", nil, domain.ErrUnauthorized
	}
	token = uuid.New().String()
	if err := s.sessionRepo.Create(ctx, token, domain.SessionData{
		AgentID:   a.AgentID,
		FullName:  a.FullName,
		ShortName: a.ShortName,
	}, 24*time.Hour); err != nil {
		return "", nil, err
	}
	return token, a, nil
}

func (s *AuthService) Logout(ctx context.Context, token string) error {
	return s.sessionRepo.Delete(ctx, token)
}
