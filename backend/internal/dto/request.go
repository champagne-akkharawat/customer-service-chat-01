package dto

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type SendMessageRequest struct {
	Content string `json:"content"`
}

type OwnershipRequest struct {
	Action string `json:"action"` // "take" | "release"
}
