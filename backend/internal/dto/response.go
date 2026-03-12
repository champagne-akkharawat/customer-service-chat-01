package dto

import "time"

type AgentDTO struct {
	AgentID   string `json:"agentId"`
	Email     string `json:"email"`
	FullName  string `json:"fullName"`
	ShortName string `json:"shortName"`
}

type LoginResponse struct {
	Token string   `json:"token"`
	Agent AgentDTO `json:"agent"`
}

type ChannelDTO struct {
	ChannelID int    `json:"channelId"`
	Name      string `json:"name"`
	Type      string `json:"type"`
}

type OwnerDTO struct {
	AgentID   string `json:"agentId"`
	FullName  string `json:"fullName"`
	ShortName string `json:"shortName"`
}

type LastMessageDTO struct {
	Preview   string    `json:"preview"`
	Timestamp time.Time `json:"timestamp"`
}

type ConversationCustomerDTO struct {
	CustomerID string `json:"customerId"`
	FullName   string `json:"fullName"`
	ShortName  string `json:"shortName"`
}

type ConversationDTO struct {
	ConversationID string                  `json:"conversationId"`
	Status         string                  `json:"status"`
	Channel        ChannelDTO              `json:"channel"`
	Customer       ConversationCustomerDTO `json:"customer"`
	Owner          *OwnerDTO               `json:"owner"`
	LastMessage    *LastMessageDTO         `json:"lastMessage"`
	CreatedAt      time.Time               `json:"createdAt"`
	UpdatedAt      time.Time               `json:"updatedAt"`
}

type SenderDTO struct {
	Type      string  `json:"type"` // "agent" | "customer"
	AgentID   *string `json:"agentId,omitempty"`
	FullName  string  `json:"fullName"`
	ShortName string  `json:"shortName"`
}

type MessageDTO struct {
	MessageID      string    `json:"messageId"`
	ConversationID string    `json:"conversationId"`
	Sender         SenderDTO `json:"sender"`
	Content        string    `json:"content"`
	CreatedAt      time.Time `json:"createdAt"`
}

type CustomerConversationStatusDTO struct {
	Status string `json:"status"` // "waiting" | "ongoing" | "none"
}

type CustomerDTO struct {
	CustomerID         string `json:"customerId"`
	FullName           string `json:"fullName"`
	ShortName          string `json:"shortName"`
	Phone              string `json:"phone"`
	Email              string `json:"email"`
	Location           string `json:"location"`
	ConversationStatus string `json:"conversationStatus"` // "waiting" | "ongoing" | "none"
}

type ErrorResponse struct {
	Error string `json:"error"`
}
