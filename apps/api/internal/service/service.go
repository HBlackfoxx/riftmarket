package service

import (
	"github.com/riftmarket/api/internal/config"
	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/repository"
)

// Services holds all service instances
type Services struct {
	Collection *CollectionService
	Token      *TokenService
	Listing    *ListingService
	Auth       *AuthService
	Offer      *OfferService
	Alchemy    *AlchemyService
}

// NewServices creates all services
func NewServices(repos *repository.Repositories, redis *database.Redis, cfg *config.Config) *Services {
	alchemy := NewAlchemyService(cfg.AlchemyAPIKey, redis)
	collection := NewCollectionService(repos.Collection, redis)
	collection.SetAlchemyService(alchemy)

	return &Services{
		Collection: collection,
		Token:      NewTokenService(repos.Token, redis),
		Listing:    NewListingService(repos.Listing, repos.Token, redis),
		Auth:       NewAuthService(repos.User, redis, cfg),
		Offer:      NewOfferService(repos.Offer, repos.Token, redis),
		Alchemy:    alchemy,
	}
}
