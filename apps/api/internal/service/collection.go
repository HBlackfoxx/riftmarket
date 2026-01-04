package service

import (
	"context"
	"encoding/json"
	"time"

	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
	"github.com/riftmarket/api/internal/repository"
)

// CollectionService handles collection business logic
type CollectionService struct {
	repo  *repository.CollectionRepository
	redis *database.Redis
}

// NewCollectionService creates a new collection service
func NewCollectionService(repo *repository.CollectionRepository, redis *database.Redis) *CollectionService {
	return &CollectionService{repo: repo, redis: redis}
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

func (s *CollectionService) cacheKey(chainID int, address string) string {
	return "collection:" + string(rune(chainID)) + ":" + address
}
