package repository

import (
	"context"
	"errors"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type CustomerRepo struct{ pool *pgxpool.Pool }

func NewCustomerRepo(pool *pgxpool.Pool) *CustomerRepo { return &CustomerRepo{pool: pool} }

func (r *CustomerRepo) FindByID(ctx context.Context, id string) (*domain.Customer, error) {
	var c domain.Customer
	err := r.pool.QueryRow(ctx,
		`SELECT customer_id, full_name, short_name, COALESCE(phone,''), COALESCE(email,''), COALESCE(location,'') FROM customers WHERE customer_id = $1`,
		id,
	).Scan(&c.CustomerID, &c.FullName, &c.ShortName, &c.Phone, &c.Email, &c.Location)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, domain.ErrNotFound
	}
	return &c, err
}
