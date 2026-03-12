package handler

import (
	"log"
	"net/http"

	"github.com/aura/cs-chat/internal/repository"
	"github.com/aura/cs-chat/internal/ws"
	"github.com/gorilla/websocket"
)

var upgrader = websocket.Upgrader{
	ReadBufferSize:  1024,
	WriteBufferSize: 1024,
	CheckOrigin:     func(r *http.Request) bool { return true }, // allow all origins in dev
}

// WSHandler handles WebSocket upgrade requests.
type WSHandler struct {
	hub         *ws.Hub
	sessionRepo *repository.SessionRepo
}

// NewWSHandler creates a new WSHandler.
func NewWSHandler(hub *ws.Hub, sessionRepo *repository.SessionRepo) *WSHandler {
	return &WSHandler{hub: hub, sessionRepo: sessionRepo}
}

// Upgrade upgrades the HTTP connection to a WebSocket connection.
func (h *WSHandler) Upgrade(w http.ResponseWriter, r *http.Request) {
	token := r.URL.Query().Get("token")
	if token == "" {
		writeError(w, http.StatusUnauthorized, "missing token")
		return
	}
	data, err := h.sessionRepo.Get(r.Context(), token)
	if err != nil {
		writeError(w, http.StatusUnauthorized, "invalid or expired token")
		return
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Printf("ws upgrade: %v", err)
		return
	}

	c := ws.NewConnection(h.hub, conn, data.AgentID)
	h.hub.Register(c)

	go c.WritePump()
	go c.ReadPump()
}
