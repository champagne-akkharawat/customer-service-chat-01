package repository

import (
	"context"
	"errors"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type MessageRepo struct{ pool *pgxpool.Pool }

func NewMessageRepo(pool *pgxpool.Pool) *MessageRepo { return &MessageRepo{pool: pool} }

func (r *MessageRepo) FindByConversation(ctx context.Context, convID string) ([]domain.Message, error) {
	rows, err := r.pool.Query(ctx, `
        SELECT message_id, conversation_id, sender_type, sender_agent_id,
               sender_name, sender_short_name, content, created_at
        FROM conversation_histories
        WHERE conversation_id = $1
        ORDER BY created_at ASC
    `, convID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var msgs []domain.Message
	for rows.Next() {
		var m domain.Message
		if err := rows.Scan(
			&m.MessageID, &m.ConversationID, &m.SenderType, &m.SenderAgentID,
			&m.SenderName, &m.SenderShortName, &m.Content, &m.CreatedAt,
		); err != nil {
			return nil, err
		}
		msgs = append(msgs, m)
	}
	return msgs, rows.Err()
}

func (r *MessageRepo) Insert(ctx context.Context, convID string, agentID *string, senderName, senderShortName, content string) (*domain.Message, error) {
	senderType := "customer"
	if agentID != nil {
		senderType = "agent"
	}
	var m domain.Message
	err := r.pool.QueryRow(ctx, `
        INSERT INTO conversation_histories
            (conversation_id, sender_type, sender_agent_id, sender_name, sender_short_name, content)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING message_id, conversation_id, sender_type, sender_agent_id,
                  sender_name, sender_short_name, content, created_at
    `, convID, senderType, agentID, senderName, senderShortName, content,
	).Scan(
		&m.MessageID, &m.ConversationID, &m.SenderType, &m.SenderAgentID,
		&m.SenderName, &m.SenderShortName, &m.Content, &m.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	return &m, err
}
