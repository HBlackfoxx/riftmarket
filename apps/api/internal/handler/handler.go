package handler

import (
	"github.com/riftmarket/api/internal/config"
	"github.com/riftmarket/api/internal/service"
)

// Handlers holds all handler instances
type Handlers struct {
	Health  *HealthHandler
	Auth    *AuthHandler
	GraphQL *GraphQLHandler
}

// NewHandlers creates all handlers
func NewHandlers(services *service.Services, cfg *config.Config) *Handlers {
	return &Handlers{
		Health:  NewHealthHandler(services),
		Auth:    NewAuthHandler(services.Auth),
		GraphQL: NewGraphQLHandler(services, cfg),
	}
}
