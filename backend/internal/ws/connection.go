package ws

import (
	"encoding/json"
	"log"
	"time"

	"github.com/gorilla/websocket"
)

const (
	writeWait      = 10 * time.Second
	pongWait       = 60 * time.Second
	pingPeriod     = (pongWait * 9) / 10
	maxMessageSize = 512
)

// ClientMessage is a message sent from client to server.
type ClientMessage struct {
	Event string          `json:"event"`
	Data  json.RawMessage `json:"data"`
}

// ViewOpenData is the payload for view:open events.
type ViewOpenData struct {
	ConversationID string `json:"conversationId"`
}

// Connection represents a single WebSocket client connection.
type Connection struct {
	hub                  *Hub
	conn                 *websocket.Conn
	agentID              string
	send                 chan []byte
	activeConversationID *string
}

// NewConnection creates a new Connection for the given hub, websocket, and agent.
func NewConnection(hub *Hub, conn *websocket.Conn, agentID string) *Connection {
	return &Connection{
		hub:     hub,
		conn:    conn,
		agentID: agentID,
		send:    make(chan []byte, 256),
	}
}

// ReadPump reads messages from the WebSocket and dispatches view:open / view:close to the hub.
func (c *Connection) ReadPump() {
	defer func() {
		c.hub.unregister(c)
		c.conn.Close()
	}()
	c.conn.SetReadLimit(maxMessageSize)
	c.conn.SetReadDeadline(time.Now().Add(pongWait))
	c.conn.SetPongHandler(func(string) error {
		c.conn.SetReadDeadline(time.Now().Add(pongWait))
		return nil
	})

	for {
		_, msg, err := c.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				log.Printf("ws read error: %v", err)
			}
			break
		}
		var cm ClientMessage
		if err := json.Unmarshal(msg, &cm); err != nil {
			continue
		}
		switch cm.Event {
		case "view:open":
			var d ViewOpenData
			if err := json.Unmarshal(cm.Data, &d); err == nil && d.ConversationID != "" {
				c.hub.handleViewOpen(c, d.ConversationID)
			}
		case "view:close":
			var d ViewOpenData
			if err := json.Unmarshal(cm.Data, &d); err == nil && d.ConversationID != "" {
				c.hub.handleViewClose(c, d.ConversationID)
			}
		}
	}
}

// WritePump drains the send channel and writes to the WebSocket.
func (c *Connection) WritePump() {
	ticker := time.NewTicker(pingPeriod)
	defer func() {
		ticker.Stop()
		c.conn.Close()
	}()
	for {
		select {
		case msg, ok := <-c.send:
			c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if !ok {
				c.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}
			if err := c.conn.WriteMessage(websocket.TextMessage, msg); err != nil {
				return
			}
		case <-ticker.C:
			c.conn.SetWriteDeadline(time.Now().Add(writeWait))
			if err := c.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}
