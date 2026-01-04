package service

import (
	"context"
	"errors"
	"time"

	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
	"github.com/riftmarket/api/internal/repository"
)

var (
	ErrListingNotFound  = errors.New("listing not found")
	ErrInvalidSignature = errors.New("invalid signature")
	ErrNotOwner         = errors.New("not the token owner")
	ErrAlreadyListed    = errors.New("token already listed")
	ErrListingNotActive = errors.New("listing is not active")
)

// ListingService handles listing business logic
type ListingService struct {
	repo      *repository.ListingRepository
	tokenRepo *repository.TokenRepository
	redis     *database.Redis
}

// NewListingService creates a new listing service
func NewListingService(repo *repository.ListingRepository, tokenRepo *repository.TokenRepository, redis *database.Redis) *ListingService {
	return &ListingService{repo: repo, tokenRepo: tokenRepo, redis: redis}
}

// CreateListingInput holds input for creating a listing
type CreateListingInput struct {
	ChainID           int
	CollectionAddress string
	TokenID           string
	MakerAddress      string
	TakerAddress      string
	PaymentToken      string
	Price             string
	Salt              string
	StartTime         time.Time
	EndTime           time.Time
	OrderHash         string
	Signature         string
}

// Create creates a new listing
func (s *ListingService) Create(ctx context.Context, input CreateListingInput) (*model.Listing, error) {
	// Verify token ownership
	token, err := s.tokenRepo.GetByID(ctx, input.ChainID, input.CollectionAddress, input.TokenID)
	if err != nil {
		return nil, err
	}
	if token.OwnerAddress != input.MakerAddress {
		return nil, ErrNotOwner
	}

	// Check for existing active listing
	existingListing, err := s.repo.GetActiveByToken(ctx, input.ChainID, input.CollectionAddress, input.TokenID)
	if err == nil && existingListing != nil {
		return nil, ErrAlreadyListed
	}

	// TODO: Verify EIP-712 signature
	// This requires interaction with the blockchain to validate

	listing := &model.Listing{
		ChainID:           input.ChainID,
		CollectionAddress: input.CollectionAddress,
		TokenID:           input.TokenID,
		MakerAddress:      input.MakerAddress,
		PaymentToken:      input.PaymentToken,
		Price:             input.Price,
		Salt:              input.Salt,
		StartTime:         input.StartTime,
		EndTime:           input.EndTime,
		OrderHash:         input.OrderHash,
		Signature:         input.Signature,
		Status:            "active",
	}

	if input.TakerAddress != "" {
		listing.TakerAddress.String = input.TakerAddress
		listing.TakerAddress.Valid = true
	}

	if err := s.repo.Create(ctx, listing); err != nil {
		return nil, err
	}

	// Invalidate cache
	s.invalidateCache(ctx, input.ChainID, input.CollectionAddress, input.TokenID)

	// Publish event for real-time updates
	s.publishListingEvent(ctx, "listing_created", listing)

	return listing, nil
}

// Cancel cancels a listing
func (s *ListingService) Cancel(ctx context.Context, id, makerAddress string) error {
	listing, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return ErrListingNotFound
	}

	if listing.MakerAddress != makerAddress {
		return ErrNotOwner
	}

	if listing.Status != "active" {
		return ErrListingNotActive
	}

	if err := s.repo.UpdateStatus(ctx, id, "cancelled"); err != nil {
		return err
	}

	// Invalidate cache
	s.invalidateCache(ctx, listing.ChainID, listing.CollectionAddress, listing.TokenID)

	// Publish event
	listing.Status = "cancelled"
	s.publishListingEvent(ctx, "listing_cancelled", listing)

	return nil
}

// GetByID retrieves a listing by ID
func (s *ListingService) GetByID(ctx context.Context, id string) (*model.Listing, error) {
	return s.repo.GetByID(ctx, id)
}

// GetActiveByToken retrieves active listing for a token
func (s *ListingService) GetActiveByToken(ctx context.Context, chainID int, collectionAddress, tokenID string) (*model.Listing, error) {
	return s.repo.GetActiveByToken(ctx, chainID, collectionAddress, tokenID)
}

// ListByCollection retrieves listings for a collection
func (s *ListingService) ListByCollection(ctx context.Context, chainID int, collectionAddress string, limit, offset int) ([]*model.Listing, error) {
	return s.repo.ListByCollection(ctx, chainID, collectionAddress, limit, offset)
}

func (s *ListingService) invalidateCache(ctx context.Context, chainID int, collectionAddress, tokenID string) {
	key := "listing:" + string(rune(chainID)) + ":" + collectionAddress + ":" + tokenID
	s.redis.Del(ctx, key)
}

func (s *ListingService) publishListingEvent(ctx context.Context, eventType string, listing *model.Listing) {
	// Publish to Redis pub/sub for real-time updates
	channel := "listings:" + listing.CollectionAddress
	s.redis.Publish(ctx, channel, eventType+":"+listing.ID)
}
