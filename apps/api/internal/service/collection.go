package service

import (
	"context"
	"database/sql"
	"encoding/json"
	"time"

	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
	"github.com/riftmarket/api/internal/repository"
)

// CollectionService handles collection business logic
type CollectionService struct {
	repo    *repository.CollectionRepository
	redis   *database.Redis
	alchemy *AlchemyService
}

// NewCollectionService creates a new collection service
func NewCollectionService(repo *repository.CollectionRepository, redis *database.Redis) *CollectionService {
	return &CollectionService{repo: repo, redis: redis}
}

// SetAlchemyService sets the Alchemy service for collection imports
func (s *CollectionService) SetAlchemyService(alchemy *AlchemyService) {
	s.alchemy = alchemy
}

// GetByAddress retrieves a collection by address
func (s *CollectionService) GetByAddress(ctx context.Context, chainID int, address string) (*model.Collection, error) {
	// Try cache first
	cacheKey := s.cacheKey(chainID, address)
	cached, err := s.redis.Get(ctx, cacheKey)
	if err == nil && cached != "" {
		var collection model.Collection
		if json.Unmarshal([]byte(cached), &collection) == nil {
			return &collection, nil
		}
	}

	// Get from database
	collection, err := s.repo.GetByAddress(ctx, chainID, address)
	if err != nil {
		return nil, err
	}

	// Cache result
	if data, err := json.Marshal(collection); err == nil {
		s.redis.Set(ctx, cacheKey, string(data), time.Minute)
	}

	return collection, nil
}

// List retrieves collections with pagination
func (s *CollectionService) List(ctx context.Context, limit, offset int) ([]*model.Collection, error) {
	return s.repo.List(ctx, limit, offset)
}

// GetStats retrieves collection statistics
func (s *CollectionService) GetStats(ctx context.Context, chainID int, address string) (*repository.CollectionStats, error) {
	return s.repo.GetStats(ctx, chainID, address)
}

// UpdateStats refreshes collection statistics
func (s *CollectionService) UpdateStats(ctx context.Context, chainID int, address string) error {
	err := s.repo.UpdateStats(ctx, chainID, address)
	if err != nil {
		return err
	}

	// Invalidate cache
	s.redis.Del(ctx, s.cacheKey(chainID, address))
	return nil
}

// IncrementVolume increases total volume when a sale occurs
func (s *CollectionService) IncrementVolume(ctx context.Context, chainID int, address string, amount string) error {
	err := s.repo.IncrementVolume(ctx, chainID, address, amount)
	if err != nil {
		return err
	}

	// Invalidate cache
	s.redis.Del(ctx, s.cacheKey(chainID, address))
	return nil
}

func (s *CollectionService) cacheKey(chainID int, address string) string {
	return "collection:" + string(rune(chainID)) + ":" + address
}

// Import imports a collection from Alchemy API and stores it in the database
func (s *CollectionService) Import(ctx context.Context, chainID int, address string) (*model.Collection, error) {
	// Check if collection already exists
	existing, err := s.repo.GetByAddress(ctx, chainID, address)
	if err == nil && existing != nil {
		return existing, nil
	}

	// Alchemy not configured
	if s.alchemy == nil || !s.alchemy.IsConfigured() {
		// Create a minimal collection entry
		collection := &model.Collection{
			ChainID:            chainID,
			Address:            address,
			Name:               "Unknown Collection",
			VerificationStatus: "unverified",
		}
		if err := s.repo.Create(ctx, collection); err != nil {
			return nil, err
		}
		return collection, nil
	}

	// Fetch contract metadata from Alchemy
	contractMeta, err := s.alchemy.GetContractMetadata(ctx, chainID, address)
	if err != nil {
		// If Alchemy fails, create minimal collection
		collection := &model.Collection{
			ChainID:            chainID,
			Address:            address,
			Name:               "Unknown Collection",
			VerificationStatus: "unverified",
		}
		if createErr := s.repo.Create(ctx, collection); createErr != nil {
			return nil, createErr
		}
		return collection, nil
	}

	// Create collection from Alchemy data
	collection := &model.Collection{
		ChainID:            chainID,
		Address:            address,
		Name:               contractMeta.Name,
		Symbol:             sql.NullString{String: contractMeta.Symbol, Valid: contractMeta.Symbol != ""},
		VerificationStatus: "unverified",
	}

	// Add OpenSea metadata if available
	if contractMeta.OpenSeaMetadata != nil {
		osm := contractMeta.OpenSeaMetadata
		if osm.Description != "" {
			collection.Description = sql.NullString{String: osm.Description, Valid: true}
		}
		if osm.ImageURL != "" {
			collection.ImageURL = sql.NullString{String: osm.ImageURL, Valid: true}
		}
		if osm.BannerImageURL != "" {
			collection.BannerURL = sql.NullString{String: osm.BannerImageURL, Valid: true}
		}
		if osm.ExternalURL != "" {
			collection.ExternalURL = sql.NullString{String: osm.ExternalURL, Valid: true}
		}
		// Mark as verified if OpenSea has it verified
		if osm.SafelistStatus == "verified" {
			collection.VerificationStatus = "verified"
		}
	}

	if err := s.repo.Create(ctx, collection); err != nil {
		return nil, err
	}

	return collection, nil
}
