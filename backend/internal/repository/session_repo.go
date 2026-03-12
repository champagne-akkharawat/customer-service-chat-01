package repository

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"time"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/redis/go-redis/v9"
)

type SessionRepo struct{ client *redis.Client }

func NewSessionRepo(client *redis.Client) *SessionRepo { return &SessionRepo{client: client} }

func key(token string) string { return "session:" + token }

func (r *SessionRepo) Create(ctx context.Context, token string, data domain.SessionData, ttl time.Duration) error {
	b, err := json.Marshal(data)
	if err != nil {
		return fmt.Errorf("marshal session: %w", err)
	}
	return r.client.Set(ctx, key(token), b, ttl).Err()
}

func (r *SessionRepo) Get(ctx context.Context, token string) (*domain.SessionData, error) {
	b, err := r.client.Get(ctx, key(token)).Bytes()
	if errors.Is(err, redis.Nil) {
		return nil, domain.ErrUnauthorized
	}
	if err != nil {
		return nil, err
	}
	var data domain.SessionData
	if err := json.Unmarshal(b, &data); err != nil {
		return nil, fmt.Errorf("unmarshal session: %w", err)
	}
	return &data, nil
}

func (r *SessionRepo) Delete(ctx context.Context, token string) error {
	return r.client.Del(ctx, key(token)).Err()
}
