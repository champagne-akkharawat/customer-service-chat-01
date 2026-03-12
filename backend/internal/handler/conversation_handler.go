package handler

import (
	"errors"
	"net/http"

	"github.com/aura/cs-chat/internal/domain"
	"github.com/aura/cs-chat/internal/dto"
	"github.com/aura/cs-chat/internal/service"
)

type ConversationHandler struct{ svc *service.ConversationService }

func NewConversationHandler(svc *service.ConversationService) *ConversationHandler {
	return &ConversationHandler{svc: svc}
}

func (h *ConversationHandler) List(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	agent := agentFromContext(r.Context())

	ownerFilter := q.Get("owner")
	if ownerFilter == "me" && agent != nil {
		ownerFilter = agent.AgentID
	}

	rows, err := h.svc.ListConversations(r.Context(), domain.ConvFilters{
		Status:  q.Get("status"),
		OwnerID: ownerFilter,
		Channel: q.Get("channel"),
		Search:  q.Get("search"),
	})
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}
	result := make([]dto.ConversationDTO, 0, len(rows))
	for _, row := range rows {
		result = append(result, convRowToDTO(row))
	}
	writeJSON(w, http.StatusOK, result)
}

func (h *ConversationHandler) Get(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	row, err := h.svc.GetConversation(r.Context(), id)
	if errors.Is(err, domain.ErrNotFound) {
		writeError(w, http.StatusNotFound, "conversation not found")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}
	writeJSON(w, http.StatusOK, convRowToDTO(*row))
}

func (h *ConversationHandler) Ownership(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	agent := agentFromContext(r.Context())

	var req dto.OwnershipRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	var (
		row *domain.ConvRow
		err error
	)
	switch req.Action {
	case "take":
		row, err = h.svc.TakeOwnership(r.Context(), id, agent.AgentID)
	case "release":
		row, err = h.svc.ReleaseOwnership(r.Context(), id, agent.AgentID)
	default:
		writeError(w, http.StatusBadRequest, `action must be "take" or "release"`)
		return
	}

	if errors.Is(err, domain.ErrNotFound) {
		writeError(w, http.StatusNotFound, "conversation not found")
		return
	}
	if errors.Is(err, domain.ErrConflict) {
		writeError(w, http.StatusConflict, "ownership conflict")
		return
	}
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}
	writeJSON(w, http.StatusOK, convRowToDTO(*row))
}

func convRowToDTO(row domain.ConvRow) dto.ConversationDTO {
	d := dto.ConversationDTO{
		ConversationID: row.ConversationID,
		Status:         row.Status,
		Channel: dto.ChannelDTO{
			ChannelID: row.ChannelID,
			Name:      row.ChannelName,
			Type:      row.ChannelType,
		},
		Customer: dto.ConversationCustomerDTO{
			CustomerID: row.CustomerID,
			FullName:   row.CustomerFullName,
			ShortName:  row.CustomerShortName,
		},
		CreatedAt: row.CreatedAt,
		UpdatedAt: row.UpdatedAt,
	}
	if row.OwnerFullName != nil {
		d.Owner = &dto.OwnerDTO{
			AgentID:   *row.OwnerAgentID,
			FullName:  *row.OwnerFullName,
			ShortName: *row.OwnerShortName,
		}
	}
	if row.LastMessageContent != nil {
		d.LastMessage = &dto.LastMessageDTO{
			Preview:   *row.LastMessageContent,
			Timestamp: *row.LastMessageAt,
		}
	}
	return d
}
