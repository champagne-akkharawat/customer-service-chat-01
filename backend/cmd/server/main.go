package main

import (
	"context"
	"log"
	"net/http"
	"os/signal"
	"syscall"

	"github.com/aura/cs-chat/internal/config"
	internaldb "github.com/aura/cs-chat/internal/db"
	"github.com/aura/cs-chat/internal/handler"
	"github.com/aura/cs-chat/internal/platform/db"
	rdb "github.com/aura/cs-chat/internal/platform/redis"
	"github.com/aura/cs-chat/internal/pubsub"
)

func main() {
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGTERM, syscall.SIGINT)
	defer stop()

	cfg := config.Load()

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

	if err := internaldb.RunMigrations(ctx, pool); err != nil {
		log.Fatalf("run migrations: %v", err)
	}

	publisher := pubsub.New(redisClient)

	router := handler.NewRouter(pool, redisClient, publisher)

	srv := &http.Server{
		Addr:    ":" + cfg.Port,
		Handler: router,
	}

	go func() {
		log.Printf("server listening on :%s", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("listen: %v", err)
		}
	}()

	<-ctx.Done()
	log.Println("shutting down...")
	srv.Shutdown(context.Background())
}
