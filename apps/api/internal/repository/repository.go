package repository

import (
	"github.com/riftmarket/api/internal/database"
)

// Repositories holds all repository instances
type Repositories struct {
	Collection *CollectionRepository
	Token      *TokenRepository
	Listing    *ListingRepository
	User       *UserRepository
	Offer      *OfferRepository
}

// NewRepositories creates all repositories
func NewRepositories(db *database.Postgres) *Repositories {
	return &Repositories{
		Collection: NewCollectionRepository(db),
		Token:      NewTokenRepository(db),
		Listing:    NewListingRepository(db),
		User:       NewUserRepository(db),
		Offer:      NewOfferRepository(db),
	}
}
