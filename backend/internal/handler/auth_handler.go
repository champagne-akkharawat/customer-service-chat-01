package handler

import (
	"errors"
	"net/http"
	"strings"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/aura/cs-chat/internal/dto"
	"github.com/aura/cs-chat/internal/service"
)

type AuthHandler struct{ svc *service.AuthService }

func NewAuthHandler(svc *service.AuthService) *AuthHandler { return &AuthHandler{svc: svc} }

func (h *AuthHandler) Login(w http.ResponseWriter, r *http.Request) {
	var req dto.LoginRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Email == "" || req.Password == "" {
		writeError(w, http.StatusBadRequest, "email and password are required")
		return
	}
	token, agent, err := h.svc.Login(r.Context(), req.Email, req.Password)
	if errors.Is(err, domain.ErrUnauthorized) {
		writeError(w, http.StatusUnauthorized, "invalid credentials")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}
	writeJSON(w, http.StatusOK, dto.LoginResponse{
		Token: token,
		Agent: dto.AgentDTO{
			AgentID:   agent.AgentID,
			Email:     agent.Email,
			FullName:  agent.FullName,
			ShortName: agent.ShortName,
		},
	})
}

func (h *AuthHandler) Logout(w http.ResponseWriter, r *http.Request) {
	auth := r.Header.Get("Authorization")
	token := strings.TrimPrefix(auth, "Bearer ")
	_ = h.svc.Logout(r.Context(), token)
	w.WriteHeader(http.StatusNoContent)
}
