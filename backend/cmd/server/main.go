package main

import (
	"context"
	"log"
	"net/http"

	"github.com/aura/cs-chat/internal/config"
	"github.com/aura/cs-chat/internal/platform/db"
	rdb "github.com/aura/cs-chat/internal/platform/redis"
)

func main() {
	cfg := config.Load()

	ctx := context.Background()

	pool, err := db.New(ctx, cfg.PostgresURL)
	if err != nil {
		log.Fatalf("connect db: %v", err)
	}
	defer pool.Close()

	redisClient, err := rdb.New(cfg.RedisURL)
	if err != nil {
		log.Fatalf("connect redis: %v", err)
	}
	defer redisClient.Close()

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("ok"))
	})

	log.Printf("server listening on :%s", cfg.Port)
	if err := http.ListenAndServe(":"+cfg.Port, mux); err != nil {
		log.Fatalf("listen: %v", err)
	}
}
