package ws

import (
	"context"
	"encoding/json"
	"log"
	"sync"

	"github.com/redis/go-redis/v9"
)

// Hub maintains the set of active connections and manages Redis subscriptions.
type Hub struct {
	mu          sync.RWMutex
	connections map[*Connection]struct{}
	// convSubs tracks how many local connections are viewing each conversation.
	convSubs map[string]int
	redisSub *redis.PubSub
	rdb      *redis.Client
}

// NewHub creates a new Hub backed by the given Redis client.
func NewHub(rdb *redis.Client) *Hub {
	return &Hub{
		connections: make(map[*Connection]struct{}),
		convSubs:    make(map[string]int),
		rdb:         rdb,
	}
}

// SubscribeGlobal subscribes to events:global and dispatches to all connections.
// This runs permanently in a goroutine started at server boot.
func (h *Hub) SubscribeGlobal(ctx context.Context) {
	sub := h.rdb.Subscribe(ctx, "events:global")
	defer sub.Close()
	ch := sub.Channel()
	for {
		select {
		case <-ctx.Done():
			return
		case msg, ok := <-ch:
			if !ok {
				return
			}
			h.broadcastAll([]byte(msg.Payload))
		}
	}
}

// Register adds a connection to the hub.
func (h *Hub) Register(c *Connection) {
	h.mu.Lock()
	h.connections[c] = struct{}{}
	h.mu.Unlock()
}

func (h *Hub) unregister(c *Connection) {
	h.mu.Lock()
	defer h.mu.Unlock()
	if _, ok := h.connections[c]; ok {
		delete(h.connections, c)
		close(c.send)
		if c.activeConversationID != nil {
			h.decConvSub(context.Background(), *c.activeConversationID)
			c.activeConversationID = nil
		}
	}
}

func (h *Hub) handleViewOpen(c *Connection, convID string) {
	h.mu.Lock()
	defer h.mu.Unlock()

	// Close previous conversation subscription if different
	if c.activeConversationID != nil && *c.activeConversationID != convID {
		h.decConvSub(context.Background(), *c.activeConversationID)
	}

	id := convID
	c.activeConversationID = &id

	h.convSubs[convID]++
	if h.convSubs[convID] == 1 {
		// First local connection to view this conversation — subscribe
		go h.subscribeConversation(convID)
	}
}

func (h *Hub) handleViewClose(c *Connection, convID string) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if c.activeConversationID == nil || *c.activeConversationID != convID {
		return
	}
	c.activeConversationID = nil
	h.decConvSub(context.Background(), convID)
}

// decConvSub decrements the sub count and unsubscribes when it reaches 0.
// Must be called with h.mu held.
func (h *Hub) decConvSub(ctx context.Context, convID string) {
	h.convSubs[convID]--
	if h.convSubs[convID] <= 0 {
		delete(h.convSubs, convID)
		if h.redisSub != nil {
			h.redisSub.Unsubscribe(ctx, "events:conversation:"+convID)
		}
	}
}

// subscribeConversation subscribes to a per-conversation Redis channel.
// Runs in a goroutine; forwards messages only to connections viewing that conversation.
func (h *Hub) subscribeConversation(convID string) {
	ctx := context.Background()
	channel := "events:conversation:" + convID
	sub := h.rdb.Subscribe(ctx, channel)
	defer sub.Close()

	// Store sub reference for unsubscribe
	h.mu.Lock()
	h.redisSub = sub
	h.mu.Unlock()

	ch := sub.Channel()
	for msg := range ch {
		h.broadcastConversation(convID, []byte(msg.Payload))
	}
}

func (h *Hub) broadcastAll(payload []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	for c := range h.connections {
		select {
		case c.send <- payload:
		default:
			// Slow consumer — skip
		}
	}
}

func (h *Hub) broadcastConversation(convID string, payload []byte) {
	h.mu.RLock()
	defer h.mu.RUnlock()
	for c := range h.connections {
		if c.activeConversationID != nil && *c.activeConversationID == convID {
			select {
			case c.send <- payload:
			default:
			}
		}
	}
}

// BroadcastLocal publishes directly to all local connections (used by ingest service
// to also notify agents on this server instance without going through Redis).
func (h *Hub) BroadcastLocal(payload []byte) {
	h.broadcastAll(payload)
}

// ParseEventType extracts the "event" field from a raw JSON payload without full unmarshal.
func ParseEventType(payload []byte) string {
	var envelope struct {
		Event string `json:"event"`
	}
	json.Unmarshal(payload, &envelope)
	return envelope.Event
}

// Suppress unused import warning
var _ = log.Printf
