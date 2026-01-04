package service

import (
	"context"
	"encoding/json"
	"time"

	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
	"github.com/riftmarket/api/internal/repository"
)

// TokenService handles token business logic
type TokenService struct {
	repo  *repository.TokenRepository
	redis *database.Redis
}

// NewTokenService creates a new token service
func NewTokenService(repo *repository.TokenRepository, redis *database.Redis) *TokenService {
	return &TokenService{repo: repo, redis: redis}
}

// GetByID retrieves a token by ID
func (s *TokenService) GetByID(ctx context.Context, chainID int, collectionAddress, tokenID string) (*model.Token, error) {
	// Try cache first
	cacheKey := s.cacheKey(chainID, collectionAddress, tokenID)
	cached, err := s.redis.Get(ctx, cacheKey)
	if err == nil && cached != "" {
		var token model.Token
		if json.Unmarshal([]byte(cached), &token) == nil {
			return &token, nil
		}
	}

	// Get from database
	token, err := s.repo.GetByID(ctx, chainID, collectionAddress, tokenID)
	if err != nil {
		return nil, err
	}

	// Cache result
	if data, err := json.Marshal(token); err == nil {
		s.redis.Set(ctx, cacheKey, string(data), 30*time.Second)
	}

	return token, nil
}

// ListByCollection retrieves tokens for a collection
func (s *TokenService) ListByCollection(ctx context.Context, chainID int, collectionAddress string, limit, offset int) ([]*model.Token, error) {
	return s.repo.ListByCollection(ctx, chainID, collectionAddress, limit, offset)
}

// ListByOwner retrieves tokens owned by an address
func (s *TokenService) ListByOwner(ctx context.Context, ownerAddress string, limit, offset int) ([]*model.Token, error) {
	return s.repo.ListByOwner(ctx, ownerAddress, limit, offset)
}

func (s *TokenService) cacheKey(chainID int, collectionAddress, tokenID string) string {
	return "token:" + string(rune(chainID)) + ":" + collectionAddress + ":" + tokenID
}
