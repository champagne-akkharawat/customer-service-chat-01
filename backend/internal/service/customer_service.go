package service

import (
	"context"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/aura/cs-chat/internal/repository"
)

type CustomerService struct {
	customerRepo *repository.CustomerRepo
	convRepo     *repository.ConversationRepo
}

func NewCustomerService(customerRepo *repository.CustomerRepo, convRepo *repository.ConversationRepo) *CustomerService {
	return &CustomerService{customerRepo: customerRepo, convRepo: convRepo}
}

func (s *CustomerService) GetCustomer(ctx context.Context, id string) (*domain.Customer, string, error) {
	customer, err := s.customerRepo.FindByID(ctx, id)
	if err != nil {
		return nil, "", err
	}
	conv, err := s.convRepo.FindLatestByCustomer(ctx, id)
	var status string
	if err == domain.ErrNotFound || conv == nil {
		status = "none"
	} else if err != nil {
		return nil, "", err
	} else {
		status = conv.Status
	}
	return customer, status, nil
}
