package handler

import (
	"errors"
	"net/http"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/aura/cs-chat/internal/dto"
	"github.com/aura/cs-chat/internal/service"
)

type CustomerHandler struct{ svc *service.CustomerService }

func NewCustomerHandler(svc *service.CustomerService) *CustomerHandler {
	return &CustomerHandler{svc: svc}
}

func (h *CustomerHandler) Get(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	customer, status, err := h.svc.GetCustomer(r.Context(), id)
	if errors.Is(err, domain.ErrNotFound) {
		writeError(w, http.StatusNotFound, "customer not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}
	writeJSON(w, http.StatusOK, dto.CustomerDTO{
		CustomerID:         customer.CustomerID,
		FullName:           customer.FullName,
		ShortName:          customer.ShortName,
		Phone:              customer.Phone,
		Email:              customer.Email,
		Location:           customer.Location,
		ConversationStatus: status,
	})
}
