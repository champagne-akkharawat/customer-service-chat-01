package handler

import (
	"net/http"

	"github.com/aura/cs-chat/internal/pubsub"
	"github.com/aura/cs-chat/internal/repository"
	"github.com/aura/cs-chat/internal/service"
	"github.com/aura/cs-chat/internal/ws"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
)

func NewRouter(pool *pgxpool.Pool, redisClient *redis.Client, publisher *pubsub.Publisher, hub *ws.Hub) http.Handler {
	// Repos
	agentRepo := repository.NewAgentRepo(pool)
	sessionRepo := repository.NewSessionRepo(redisClient)
	convRepo := repository.NewConversationRepo(pool)
	msgRepo := repository.NewMessageRepo(pool)
	customerRepo := repository.NewCustomerRepo(pool)
	channelRepo := repository.NewChannelRepo(pool)

	// Services
	authSvc := service.NewAuthService(agentRepo, sessionRepo)
	convSvc := service.NewConversationService(convRepo, publisher)
	msgSvc := service.NewMessageService(convRepo, msgRepo, agentRepo, publisher)
	customerSvc := service.NewCustomerService(customerRepo, convRepo)
	channelSvc := service.NewChannelService(channelRepo)

	// Handlers
	authH := NewAuthHandler(authSvc)
	convH := NewConversationHandler(convSvc)
	msgH := NewMessageHandler(msgSvc)
	customerH := NewCustomerHandler(customerSvc)
	channelH := NewChannelHandler(channelSvc)
	wsH := NewWSHandler(hub, sessionRepo)

	auth := func(h http.HandlerFunc) http.HandlerFunc {
		return RequireAuth(sessionRepo, h)
	}

	mux := http.NewServeMux()

	mux.HandleFunc("POST /auth/login", authH.Login)
	mux.HandleFunc("POST /auth/logout", auth(authH.Logout))

	mux.HandleFunc("GET /conversations", auth(convH.List))
	mux.HandleFunc("GET /conversations/{id}", auth(convH.Get))
	mux.HandleFunc("PUT /conversations/{id}/ownership", auth(convH.Ownership))

	mux.HandleFunc("GET /conversations/{id}/messages", auth(msgH.List))
	mux.HandleFunc("POST /conversations/{id}/messages", auth(msgH.Send))

	mux.HandleFunc("GET /customers/{id}", auth(customerH.Get))
	mux.HandleFunc("GET /channels", auth(channelH.List))

	mux.HandleFunc("GET /ws", wsH.Upgrade)

	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("ok"))
	})

	return corsMiddleware(mux)
}

func corsMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}
