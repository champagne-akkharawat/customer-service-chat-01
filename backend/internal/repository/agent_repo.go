package repository

import (
	"context"
	"errors"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type AgentRepo struct{ pool *pgxpool.Pool }

func NewAgentRepo(pool *pgxpool.Pool) *AgentRepo { return &AgentRepo{pool: pool} }

func (r *AgentRepo) FindByEmail(ctx context.Context, email string) (*domain.Agent, error) {
	var a domain.Agent
	err := r.pool.QueryRow(ctx,
		`SELECT agent_id, email, password_hash, full_name, short_name FROM agents WHERE email = $1`,
		email,
	).Scan(&a.AgentID, &a.Email, &a.PasswordHash, &a.FullName, &a.ShortName)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	return &a, err
}

func (r *AgentRepo) FindByID(ctx context.Context, id string) (*domain.Agent, error) {
	var a domain.Agent
	err := r.pool.QueryRow(ctx,
		`SELECT agent_id, email, password_hash, full_name, short_name FROM agents WHERE agent_id = $1`,
		id,
	).Scan(&a.AgentID, &a.Email, &a.PasswordHash, &a.FullName, &a.ShortName)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	return &a, err
}
