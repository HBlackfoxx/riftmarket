package handler

import (
	"context"
	"encoding/json"
	"strconv"
	"sync"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/gofiber/fiber/v3/middleware/adaptor"
	"github.com/gorilla/websocket"
	"github.com/riftmarket/api/internal/database"
	"go.uber.org/zap"
	"net/http"
)

// WebSocketEvent represents an event sent over WebSocket
type WebSocketEvent struct {
	Type      string      `json:"type"`
	Timestamp int64       `json:"timestamp"`
	Data      interface{} `json:"data"`
}

// Event types
const (
	EventListingCreated  = "listing:created"
	EventListingCanceled = "listing:canceled"
	EventListingSold     = "listing:sold"
	EventOfferCreated    = "offer:created"
	EventOfferCanceled   = "offer:canceled"
	EventOfferAccepted   = "offer:accepted"
)

// Redis channels
const (
	ChannelMarketplace = "marketplace:events"
)

// Client represents a WebSocket client connection
type Client struct {
	conn    *websocket.Conn
	send    chan []byte
	chainId int
	handler *WebSocketHandler
}

// WebSocketHandler handles WebSocket connections
type WebSocketHandler struct {
	redis    *database.Redis
	clients  map[*Client]bool
	mutex    sync.RWMutex
	logger   *zap.SugaredLogger
	upgrader websocket.Upgrader
}

// NewWebSocketHandler creates a new WebSocket handler
func NewWebSocketHandler(redis *database.Redis, logger *zap.SugaredLogger) *WebSocketHandler {
	h := &WebSocketHandler{
		redis:   redis,
		clients: make(map[*Client]bool),
		logger:  logger,
		upgrader: websocket.Upgrader{
			CheckOrigin: func(r *http.Request) bool {
				return true // Allow all origins for now
			},
			ReadBufferSize:  1024,
			WriteBufferSize: 1024,
		},
	}

	// Start Redis subscriber
	go h.subscribeToEvents()

	return h
}

// Handle handles WebSocket upgrade and connections using Fiber adaptor
func (h *WebSocketHandler) Handle(c fiber.Ctx) error {
	// Get chain ID from query params (optional filter)
	chainId := 0
	if id := c.Query("chainId"); id != "" {
		if parsed, err := strconv.Atoi(id); err == nil {
			chainId = parsed
		}
	}

	// Use adaptor to convert Fiber context to http.Handler
	handler := http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		conn, err := h.upgrader.Upgrade(w, r, nil)
		if err != nil {
			h.logger.Warnf("WebSocket upgrade failed: %v", err)
			return
		}

		client := &Client{
			conn:    conn,
			send:    make(chan []byte, 256),
			chainId: chainId,
			handler: h,
		}

		h.registerClient(client)
		defer h.unregisterClient(client)

		// Start writer goroutine
		go h.writePump(client)

		// Read pump - handles incoming messages and ping/pong
		h.readPump(client)
	})

	return adaptor.HTTPHandler(handler)(c)
}

func (h *WebSocketHandler) registerClient(client *Client) {
	h.mutex.Lock()
	h.clients[client] = true
	h.mutex.Unlock()
	h.logger.Debugf("WebSocket client connected, total: %d", len(h.clients))
}

func (h *WebSocketHandler) unregisterClient(client *Client) {
	h.mutex.Lock()
	if _, ok := h.clients[client]; ok {
		delete(h.clients, client)
		close(client.send)
	}
	h.mutex.Unlock()
	h.logger.Debugf("WebSocket client disconnected, total: %d", len(h.clients))
}

func (h *WebSocketHandler) readPump(client *Client) {
	defer client.conn.Close()

	client.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
	client.conn.SetPongHandler(func(string) error {
		client.conn.SetReadDeadline(time.Now().Add(60 * time.Second))
		return nil
	})

	for {
		_, _, err := client.conn.ReadMessage()
		if err != nil {
			if websocket.IsUnexpectedCloseError(err, websocket.CloseGoingAway, websocket.CloseAbnormalClosure) {
				h.logger.Warnf("WebSocket read error: %v", err)
			}
			break
		}
	}
}

func (h *WebSocketHandler) writePump(client *Client) {
	ticker := time.NewTicker(30 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case message, ok := <-client.send:
			client.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if !ok {
				client.conn.WriteMessage(websocket.CloseMessage, []byte{})
				return
			}

			if err := client.conn.WriteMessage(websocket.TextMessage, message); err != nil {
				h.logger.Warnf("WebSocket write error: %v", err)
				return
			}

		case <-ticker.C:
			client.conn.SetWriteDeadline(time.Now().Add(10 * time.Second))
			if err := client.conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				return
			}
		}
	}
}

// subscribeToEvents subscribes to Redis pub/sub and broadcasts to clients
func (h *WebSocketHandler) subscribeToEvents() {
	ctx := context.Background()
	pubsub := h.redis.Subscribe(ctx, ChannelMarketplace)
	defer pubsub.Close()

	ch := pubsub.Channel()
	for msg := range ch {
		h.broadcast([]byte(msg.Payload))
	}
}

// broadcast sends a message to all connected clients
func (h *WebSocketHandler) broadcast(message []byte) {
	h.mutex.RLock()
	defer h.mutex.RUnlock()

	for client := range h.clients {
		select {
		case client.send <- message:
		default:
			// Client buffer full, close connection
			close(client.send)
			delete(h.clients, client)
		}
	}
}

// Publish publishes an event to Redis for broadcasting
func (h *WebSocketHandler) Publish(ctx context.Context, eventType string, data interface{}) error {
	event := WebSocketEvent{
		Type:      eventType,
		Timestamp: time.Now().UnixMilli(),
		Data:      data,
	}

	payload, err := json.Marshal(event)
	if err != nil {
		return err
	}

	return h.redis.Publish(ctx, ChannelMarketplace, payload)
}
