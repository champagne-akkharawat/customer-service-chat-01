package config

import "os"

type Config struct {
	PostgresURL      string
	RedisURL         string
	SQSEndpoint      string
	SQSIncomingQueue string
	SQSOutgoingQueue string
	Port             string
}

func Load() Config {
	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	return Config{
		PostgresURL:      os.Getenv("POSTGRES_URL"),
		RedisURL:         os.Getenv("REDIS_URL"),
		SQSEndpoint:      os.Getenv("SQS_ENDPOINT"),
		SQSIncomingQueue: os.Getenv("SQS_INCOMING_QUEUE"),
		SQSOutgoingQueue: os.Getenv("SQS_OUTGOING_QUEUE"),
		Port:             port,
	}
}
