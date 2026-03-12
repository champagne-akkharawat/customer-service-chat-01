package handler

import (
	"errors"
	"net/http"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/aura/cs-chat/internal/dto"
	"github.com/aura/cs-chat/internal/service"
)

type MessageHandler struct{ svc *service.MessageService }

func NewMessageHandler(svc *service.MessageService) *MessageHandler {
	return &MessageHandler{svc: svc}
}

func (h *MessageHandler) List(w http.ResponseWriter, r *http.Request) {
	convID := r.PathValue("id")
	msgs, err := h.svc.ListMessages(r.Context(), convID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}
	result := make([]dto.MessageDTO, 0, len(msgs))
	for _, m := range msgs {
		result = append(result, msgToDTO(m))
	}
	writeJSON(w, http.StatusOK, result)
}

func (h *MessageHandler) Send(w http.ResponseWriter, r *http.Request) {
	convID := r.PathValue("id")
	agent := agentFromContext(r.Context())

	var req dto.SendMessageRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if req.Content == "" {
		writeError(w, http.StatusBadRequest, "content is required")
		return
	}

	msg, err := h.svc.Send(r.Context(), convID, agent.AgentID, req.Content)
	if errors.Is(err, domain.ErrNotFound) {
		writeError(w, http.StatusNotFound, "conversation not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}
	writeJSON(w, http.StatusCreated, msgToDTO(*msg))
}

func msgToDTO(m domain.Message) dto.MessageDTO {
	return dto.MessageDTO{
		MessageID:      m.MessageID,
		ConversationID: m.ConversationID,
		Sender: dto.SenderDTO{
			Type:      m.SenderType,
			AgentID:   m.SenderAgentID,
			FullName:  m.SenderName,
			ShortName: m.SenderShortName,
		},
		Content:   m.Content,
		CreatedAt: m.CreatedAt,
	}
}
