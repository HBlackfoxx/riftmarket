package handler

import (
	"github.com/riftmarket/api/internal/config"
	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/service"
	"go.uber.org/zap"
)

// Handlers holds all handler instances
type Handlers struct {
	Health     *HealthHandler
	Auth       *AuthHandler
	GraphQL    *GraphQLHandler
	Offer      *OfferHandler
	Listing    *ListingHandler
	Token      *TokenHandler
	Collection *CollectionHandler
	WebSocket  *WebSocketHandler
	Wallet     *WalletHandler
}

// NewHandlers creates all handlers
func NewHandlers(services *service.Services, cfg *config.Config, redis *database.Redis, logger *zap.SugaredLogger) *Handlers {
	return &Handlers{
		Health:     NewHealthHandler(services),
		Auth:       NewAuthHandler(services.Auth),
		GraphQL:    NewGraphQLHandler(services, cfg),
		Offer:      NewOfferHandler(services.Offer),
		Listing:    NewListingHandler(services.Listing),
		Token:      NewTokenHandler(services.Token),
		Collection: NewCollectionHandler(services.Collection),
		WebSocket:  NewWebSocketHandler(redis, logger),
		Wallet:     NewWalletHandler(services.Alchemy),
	}
}
