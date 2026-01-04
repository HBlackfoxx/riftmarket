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
	ErrOfferNotFound      = errors.New("offer not found")
	ErrOfferExpired       = errors.New("offer has expired")
	ErrOfferNotActive     = errors.New("offer is not active")
	ErrNotOfferMaker      = errors.New("not the offer maker")
	ErrOfferAlreadyExists = errors.New("offer already exists")
)

// OfferService handles offer business logic
type OfferService struct {
	repo      *repository.OfferRepository
	tokenRepo *repository.TokenRepository
	redis     *database.Redis
}

// NewOfferService creates a new offer service
func NewOfferService(repo *repository.OfferRepository, tokenRepo *repository.TokenRepository, redis *database.Redis) *OfferService {
	return &OfferService{repo: repo, tokenRepo: tokenRepo, redis: redis}
}

// CreateOfferInput holds input for creating an offer
type CreateOfferInput struct {
	ChainID           int
	CollectionAddress string
	TokenID           string // Optional: nil for collection offers
	MakerAddress      string
	PaymentToken      string
	Price             string
	Salt              string
	StartTime         time.Time
	EndTime           time.Time
	OrderHash         string
	Signature         string
}

// Create creates a new offer
func (s *OfferService) Create(ctx context.Context, input CreateOfferInput) (*model.Offer, error) {
	// Check for duplicate order hash
	existingOffer, err := s.repo.GetByOrderHash(ctx, input.OrderHash)
	if err == nil && existingOffer != nil {
		return nil, ErrOfferAlreadyExists
	}

	// TODO: Verify EIP-712 signature
	// This requires interaction with the blockchain to validate

	offer := &model.Offer{
		ChainID:           input.ChainID,
		CollectionAddress: input.CollectionAddress,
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

	if input.TokenID != "" {
		offer.TokenID.String = input.TokenID
		offer.TokenID.Valid = true
	}

	if err := s.repo.Create(ctx, offer); err != nil {
		return nil, err
	}

	// Invalidate cache
	s.invalidateCache(ctx, input.ChainID, input.CollectionAddress, input.TokenID)

	// Publish event for real-time updates
	s.publishOfferEvent(ctx, "offer_created", offer)

	return offer, nil
}

// Cancel cancels an offer
func (s *OfferService) Cancel(ctx context.Context, id, makerAddress string) error {
	offer, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return ErrOfferNotFound
	}

	if offer.MakerAddress != makerAddress {
		return ErrNotOfferMaker
	}

	if offer.Status != "active" {
		return ErrOfferNotActive
	}

	if err := s.repo.UpdateStatus(ctx, id, "cancelled"); err != nil {
		return err
	}

	// Invalidate cache
	tokenID := ""
	if offer.TokenID.Valid {
		tokenID = offer.TokenID.String
	}
	s.invalidateCache(ctx, offer.ChainID, offer.CollectionAddress, tokenID)

	// Publish event
	offer.Status = "cancelled"
	s.publishOfferEvent(ctx, "offer_cancelled", offer)

	return nil
}

// MarkFilled marks an offer as filled (after on-chain fulfillment)
func (s *OfferService) MarkFilled(ctx context.Context, orderHash string) error {
	offer, err := s.repo.GetByOrderHash(ctx, orderHash)
	if err != nil {
		return ErrOfferNotFound
	}

	if err := s.repo.UpdateStatus(ctx, offer.ID, "filled"); err != nil {
		return err
	}

	// Invalidate cache
	tokenID := ""
	if offer.TokenID.Valid {
		tokenID = offer.TokenID.String
	}
	s.invalidateCache(ctx, offer.ChainID, offer.CollectionAddress, tokenID)

	// Publish event
	offer.Status = "filled"
	s.publishOfferEvent(ctx, "offer_filled", offer)

	return nil
}

// GetByID retrieves an offer by ID
func (s *OfferService) GetByID(ctx context.Context, id string) (*model.Offer, error) {
	offer, err := s.repo.GetByID(ctx, id)
	if err != nil {
		return nil, ErrOfferNotFound
	}
	return offer, nil
}

// GetByOrderHash retrieves an offer by order hash
func (s *OfferService) GetByOrderHash(ctx context.Context, orderHash string) (*model.Offer, error) {
	offer, err := s.repo.GetByOrderHash(ctx, orderHash)
	if err != nil {
		return nil, ErrOfferNotFound
	}
	return offer, nil
}

// ListByToken retrieves offers for a specific token
func (s *OfferService) ListByToken(ctx context.Context, chainID int, collectionAddress, tokenID string, limit, offset int) ([]*model.Offer, error) {
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	return s.repo.ListByToken(ctx, chainID, collectionAddress, tokenID, limit, offset)
}

// ListByMaker retrieves offers made by a specific address
func (s *OfferService) ListByMaker(ctx context.Context, makerAddress string, limit, offset int) ([]*model.Offer, error) {
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	return s.repo.ListByMaker(ctx, makerAddress, limit, offset)
}

// ListByCollection retrieves collection offers
func (s *OfferService) ListByCollection(ctx context.Context, chainID int, collectionAddress string, limit, offset int) ([]*model.Offer, error) {
	if limit <= 0 {
		limit = 20
	}
	if limit > 100 {
		limit = 100
	}
	return s.repo.ListByCollection(ctx, chainID, collectionAddress, limit, offset)
}

// GetHighestByToken retrieves the highest offer for a token
func (s *OfferService) GetHighestByToken(ctx context.Context, chainID int, collectionAddress, tokenID string) (*model.Offer, error) {
	return s.repo.GetHighestByToken(ctx, chainID, collectionAddress, tokenID)
}

func (s *OfferService) invalidateCache(ctx context.Context, chainID int, collectionAddress, tokenID string) {
	key := "offers:" + string(rune(chainID)) + ":" + collectionAddress
	if tokenID != "" {
		key += ":" + tokenID
	}
	s.redis.Del(ctx, key)
}

func (s *OfferService) publishOfferEvent(ctx context.Context, eventType string, offer *model.Offer) {
	// Publish to Redis pub/sub for real-time updates
	channel := "offers:" + offer.CollectionAddress
	if offer.TokenID.Valid {
		channel += ":" + offer.TokenID.String
	}
	s.redis.Publish(ctx, channel, eventType+":"+offer.ID)
}
