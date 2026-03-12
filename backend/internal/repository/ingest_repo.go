package repository

import (
	"context"
	"errors"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type IngestRepo struct{ pool *pgxpool.Pool }

func NewIngestRepo(pool *pgxpool.Pool) *IngestRepo { return &IngestRepo{pool: pool} }

func (r *IngestRepo) FindCustomer(ctx context.Context, customerID string) (*domain.Customer, error) {
	var c domain.Customer
	err := r.pool.QueryRow(ctx,
		`SELECT customer_id, full_name, short_name, COALESCE(phone,''), COALESCE(email,''), COALESCE(location,'') FROM customers WHERE customer_id = $1`,
		customerID,
	).Scan(&c.CustomerID, &c.FullName, &c.ShortName, &c.Phone, &c.Email, &c.Location)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	return &c, err
}

// FindOrCreateConversation finds an existing waiting/ongoing conversation for the
// given customer+channel pair, or creates a new waiting conversation if none exists.
// Returns the conversation and a boolean indicating whether it was newly created.
func (r *IngestRepo) FindOrCreateConversation(ctx context.Context, customerID string, channelID int) (*domain.Conversation, bool, error) {
	var c domain.Conversation
	err := r.pool.QueryRow(ctx, `
        SELECT conversation_id, status, channel_id, customer_id, owner_agent_id, created_at, updated_at
        FROM conversations
        WHERE customer_id = $1 AND channel_id = $2 AND status IN ('waiting', 'ongoing')
        ORDER BY updated_at DESC
        LIMIT 1
    `, customerID, channelID).Scan(
		&c.ConversationID, &c.Status, &c.ChannelID, &c.CustomerID, &c.OwnerAgentID,
		&c.CreatedAt, &c.UpdatedAt,
	)
	if err == nil {
		return &c, false, nil
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return nil, false, err
	}

	// Create new conversation
	err = r.pool.QueryRow(ctx, `
        INSERT INTO conversations (status, channel_id, customer_id)
        VALUES ('waiting', $1, $2)
        RETURNING conversation_id, status, channel_id, customer_id, owner_agent_id, created_at, updated_at
    `, channelID, customerID).Scan(
		&c.ConversationID, &c.Status, &c.ChannelID, &c.CustomerID, &c.OwnerAgentID,
		&c.CreatedAt, &c.UpdatedAt,
	)
	if err != nil {
		return nil, false, err
	}
	return &c, true, nil
}

func (r *IngestRepo) InsertMessage(ctx context.Context, convID, senderName, senderShortName, content string) (*domain.Message, error) {
	var m domain.Message
	err := r.pool.QueryRow(ctx, `
        INSERT INTO conversation_histories
            (conversation_id, sender_type, sender_name, sender_short_name, content)
        VALUES ($1, 'customer', $2, $3, $4)
        RETURNING message_id, conversation_id, sender_type, sender_agent_id,
                  sender_name, sender_short_name, content, created_at
    `, convID, senderName, senderShortName, content,
	).Scan(
		&m.MessageID, &m.ConversationID, &m.SenderType, &m.SenderAgentID,
		&m.SenderName, &m.SenderShortName, &m.Content, &m.CreatedAt,
	)
	return &m, err
}
