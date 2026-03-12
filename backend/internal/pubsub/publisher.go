package pubsub

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/redis/go-redis/v9"
)

type Publisher struct{ client *redis.Client }

func New(client *redis.Client) *Publisher { return &Publisher{client: client} }

func (p *Publisher) Publish(ctx context.Context, channel string, event any) error {
	b, err := json.Marshal(event)
	if err != nil {
		return fmt.Errorf("marshal event: %w", err)
	}
	return p.client.Publish(ctx, channel, b).Err()
}
