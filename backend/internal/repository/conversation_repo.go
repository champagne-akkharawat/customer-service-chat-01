package repository

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ConversationRepo struct{ pool *pgxpool.Pool }

func NewConversationRepo(pool *pgxpool.Pool) *ConversationRepo {
	return &ConversationRepo{pool: pool}
}

const convSelectSQL = `
    SELECT
        c.conversation_id, c.status, c.channel_id, c.customer_id, c.owner_agent_id,
        c.created_at, c.updated_at,
        ch.type   AS channel_type,
        ch.name   AS channel_name,
        cu.full_name  AS customer_full_name,
        cu.short_name AS customer_short_name,
        a.full_name   AS owner_full_name,
        a.short_name  AS owner_short_name,
        lm.content    AS last_message_content,
        lm.created_at AS last_message_at
    FROM conversations c
    JOIN channels  ch ON ch.channel_id  = c.channel_id
    JOIN customers cu ON cu.customer_id = c.customer_id
    LEFT JOIN agents a ON a.agent_id = c.owner_agent_id
    LEFT JOIN LATERAL (
        SELECT content, created_at
        FROM conversation_histories
        WHERE conversation_id = c.conversation_id
        ORDER BY created_at DESC
        LIMIT 1
    ) lm ON true
`

func scanConvRow(row pgx.Row) (*domain.ConvRow, error) {
	var r domain.ConvRow
	err := row.Scan(
		&r.ConversationID, &r.Status, &r.ChannelID, &r.CustomerID, &r.OwnerAgentID,
		&r.CreatedAt, &r.UpdatedAt,
		&r.ChannelType, &r.ChannelName,
		&r.CustomerFullName, &r.CustomerShortName,
		&r.OwnerFullName, &r.OwnerShortName,
		&r.LastMessageContent, &r.LastMessageAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	return &r, err
}

func (r *ConversationRepo) FindAll(ctx context.Context, f domain.ConvFilters) ([]domain.ConvRow, error) {
	where := []string{"1=1"}
	args := []any{}
	i := 1

	if f.Status != "" {
		where = append(where, fmt.Sprintf("c.status = $%d", i))
		args = append(args, f.Status)
		i++
	}
	if f.OwnerID != "" {
		where = append(where, fmt.Sprintf("c.owner_agent_id = $%d", i))
		args = append(args, f.OwnerID)
		i++
	}
	if f.Channel != "" {
		where = append(where, fmt.Sprintf("ch.type = $%d", i))
		args = append(args, f.Channel)
		i++
	}
	if f.Search != "" {
		where = append(where, fmt.Sprintf("cu.full_name ILIKE $%d", i))
		args = append(args, "%"+f.Search+"%")
		i++
	}
	_ = i

	q := convSelectSQL + " WHERE " + strings.Join(where, " AND ") + " ORDER BY c.updated_at DESC"
	rows, err := r.pool.Query(ctx, q, args...)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var result []domain.ConvRow
	for rows.Next() {
		var row domain.ConvRow
		if err := rows.Scan(
			&row.ConversationID, &row.Status, &row.ChannelID, &row.CustomerID, &row.OwnerAgentID,
			&row.CreatedAt, &row.UpdatedAt,
			&row.ChannelType, &row.ChannelName,
			&row.CustomerFullName, &row.CustomerShortName,
			&row.OwnerFullName, &row.OwnerShortName,
			&row.LastMessageContent, &row.LastMessageAt,
		); err != nil {
			return nil, err
		}
		result = append(result, row)
	}
	return result, rows.Err()
}

func (r *ConversationRepo) FindByID(ctx context.Context, id string) (*domain.ConvRow, error) {
	row := r.pool.QueryRow(ctx, convSelectSQL+" WHERE c.conversation_id = $1", id)
	return scanConvRow(row)
}

func (r *ConversationRepo) SetOwner(ctx context.Context, id string, agentID *string, status string) error {
	_, err := r.pool.Exec(ctx,
		`UPDATE conversations SET owner_agent_id = $1, status = $2, updated_at = NOW() WHERE conversation_id = $3`,
		agentID, status, id,
	)
	return err
}

func (r *ConversationRepo) FindLatestByCustomer(ctx context.Context, customerID string) (*domain.Conversation, error) {
	var c domain.Conversation
	err := r.pool.QueryRow(ctx, `
        SELECT conversation_id, status, channel_id, customer_id, owner_agent_id, created_at, updated_at
        FROM conversations
        WHERE customer_id = $1
        ORDER BY updated_at DESC
        LIMIT 1
    `, customerID).Scan(
		&c.ConversationID, &c.Status, &c.ChannelID, &c.CustomerID, &c.OwnerAgentID,
		&c.CreatedAt, &c.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	return &c, err
}
