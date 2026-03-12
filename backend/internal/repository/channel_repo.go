package repository

import (
	"context"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ChannelRepo struct{ pool *pgxpool.Pool }

func NewChannelRepo(pool *pgxpool.Pool) *ChannelRepo { return &ChannelRepo{pool: pool} }

func (r *ChannelRepo) FindAll(ctx context.Context) ([]domain.Channel, error) {
	rows, err := r.pool.Query(ctx, `SELECT channel_id, name, type FROM channels ORDER BY channel_id`)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var channels []domain.Channel
	for rows.Next() {
		var ch domain.Channel
		if err := rows.Scan(&ch.ChannelID, &ch.Name, &ch.Type); err != nil {
			return nil, err
		}
		channels = append(channels, ch)
	}
	return channels, rows.Err()
}
