package handler

import (
	"net/http"

	"github.com/aura/cs-chat/internal/dto"
	"github.com/aura/cs-chat/internal/service"
)

type ChannelHandler struct{ svc *service.ChannelService }

func NewChannelHandler(svc *service.ChannelService) *ChannelHandler {
	return &ChannelHandler{svc: svc}
}

func (h *ChannelHandler) List(w http.ResponseWriter, r *http.Request) {
	channels, err := h.svc.ListChannels(r.Context())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}
	result := make([]dto.ChannelDTO, 0, len(channels))
	for _, ch := range channels {
		result = append(result, dto.ChannelDTO{
			ChannelID: ch.ChannelID,
			Name:      ch.Name,
			Type:      ch.Type,
		})
	}
	writeJSON(w, http.StatusOK, result)
}
