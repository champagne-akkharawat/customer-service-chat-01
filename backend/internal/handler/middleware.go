package handler

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"github.com/aura/cs-chat/internal/repository"
)

type contextKey string

const agentContextKey contextKey = "agent"

type AgentContext struct {
	AgentID   string
	FullName  string
	ShortName string
}

func agentFromContext(ctx context.Context) *AgentContext {
	v, _ := ctx.Value(agentContextKey).(*AgentContext)
	return v
}

func RequireAuth(sessionRepo *repository.SessionRepo, next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		auth := r.Header.Get("Authorization")
		token := strings.TrimPrefix(auth, "Bearer ")
		if token == "" || token == auth {
			writeError(w, http.StatusUnauthorized, "missing or invalid authorization header")
			return
		}
		data, err := sessionRepo.Get(r.Context(), token)
		if err != nil {
			writeError(w, http.StatusUnauthorized, "invalid or expired token")
			return
		}
		ctx := context.WithValue(r.Context(), agentContextKey, &AgentContext{
			AgentID:   data.AgentID,
			FullName:  data.FullName,
			ShortName: data.ShortName,
		})
		next(w, r.WithContext(ctx))
	}
}

func writeError(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func decodeJSON(r *http.Request, v any) error {
	return json.NewDecoder(r.Body).Decode(v)
}
