package domain

import (
	"errors"
	"time"
)

var (
	ErrNotFound     = errors.New("not found")
	ErrConflict     = errors.New("conflict")
	ErrUnauthorized = errors.New("unauthorized")
)

type Agent struct {
	AgentID      string
	Email        string
	PasswordHash string
	FullName     string
	ShortName    string
}

type Channel struct {
	ChannelID int
	Name      string
	Type      string // LINE | IG | FB
}

type Customer struct {
	CustomerID string
	FullName   string
	ShortName  string
	Phone      string
	Email      string
	Location   string
}

type Conversation struct {
	ConversationID string
	Status         string // waiting | ongoing
	ChannelID      int
	CustomerID     string
	OwnerAgentID   *string
	CreatedAt      time.Time
	UpdatedAt      time.Time
}

type Message struct {
	MessageID       string
	ConversationID  string
	SenderType      string // agent | customer
	SenderAgentID   *string
	SenderName      string
	SenderShortName string
	Content         string
	CreatedAt       time.Time
}

// ConvRow is a joined row returned by conversation list/get queries.
type ConvRow struct {
	Conversation
	ChannelType       string
	ChannelName       string
	CustomerFullName  string
	CustomerShortName string
	OwnerFullName     *string
	OwnerShortName    *string
	LastMessageContent *string
	LastMessageAt      *time.Time
}

// SessionData is stored in Redis per session token.
type SessionData struct {
	AgentID   string
	FullName  string
	ShortName string
}

// ConvFilters are optional filters for listing conversations.
type ConvFilters struct {
	Status  string // "" | "waiting" | "ongoing"
	OwnerID string // agent_id or "" for all, "me" handled at service layer
	Channel string // "" | "LINE" | "IG" | "FB"
	Search  string // customer name search
}
