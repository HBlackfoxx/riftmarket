package repository

import (
	"context"

	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
)

// OfferRepository handles offer data access
type OfferRepository struct {
	db *database.Postgres
}

// NewOfferRepository creates a new offer repository
func NewOfferRepository(db *database.Postgres) *OfferRepository {
	return &OfferRepository{db: db}
}

// GetByID retrieves an offer by ID
func (r *OfferRepository) GetByID(ctx context.Context, id string) (*model.Offer, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, maker_address,
		       payment_token, price, salt, start_time, end_time,
		       order_hash, signature, status, created_at, updated_at
		FROM offers
		WHERE id = $1
	`

	var o model.Offer
	err := r.db.Pool().QueryRow(ctx, query, id).Scan(
		&o.ID, &o.ChainID, &o.CollectionAddress, &o.TokenID, &o.MakerAddress,
		&o.PaymentToken, &o.Price, &o.Salt, &o.StartTime, &o.EndTime,
		&o.OrderHash, &o.Signature, &o.Status, &o.CreatedAt, &o.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &o, nil
}

// GetByOrderHash retrieves an offer by order hash
func (r *OfferRepository) GetByOrderHash(ctx context.Context, orderHash string) (*model.Offer, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, maker_address,
		       payment_token, price, salt, start_time, end_time,
		       order_hash, signature, status, created_at, updated_at
		FROM offers
		WHERE order_hash = $1
	`

	var o model.Offer
	err := r.db.Pool().QueryRow(ctx, query, orderHash).Scan(
		&o.ID, &o.ChainID, &o.CollectionAddress, &o.TokenID, &o.MakerAddress,
		&o.PaymentToken, &o.Price, &o.Salt, &o.StartTime, &o.EndTime,
		&o.OrderHash, &o.Signature, &o.Status, &o.CreatedAt, &o.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &o, nil
}

// ListByToken retrieves active offers for a specific token
func (r *OfferRepository) ListByToken(ctx context.Context, chainID int, collectionAddress, tokenID string, limit, offset int) ([]*model.Offer, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, maker_address,
		       payment_token, price, salt, start_time, end_time,
		       order_hash, signature, status, created_at, updated_at
		FROM offers
		WHERE chain_id = $1
		  AND collection_address = $2
		  AND token_id = $3
		  AND status = 'active'
		  AND start_time <= NOW()
		  AND end_time > NOW()
		ORDER BY price DESC
		LIMIT $4 OFFSET $5
	`

	rows, err := r.db.Pool().Query(ctx, query, chainID, collectionAddress, tokenID, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var offers []*model.Offer
	for rows.Next() {
		var o model.Offer
		err := rows.Scan(
			&o.ID, &o.ChainID, &o.CollectionAddress, &o.TokenID, &o.MakerAddress,
			&o.PaymentToken, &o.Price, &o.Salt, &o.StartTime, &o.EndTime,
			&o.OrderHash, &o.Signature, &o.Status, &o.CreatedAt, &o.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		offers = append(offers, &o)
	}

	return offers, nil
}

// ListByMaker retrieves offers made by a specific address
func (r *OfferRepository) ListByMaker(ctx context.Context, makerAddress string, limit, offset int) ([]*model.Offer, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, maker_address,
		       payment_token, price, salt, start_time, end_time,
		       order_hash, signature, status, created_at, updated_at
		FROM offers
		WHERE maker_address = $1
		ORDER BY created_at DESC
		LIMIT $2 OFFSET $3
	`

	rows, err := r.db.Pool().Query(ctx, query, makerAddress, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var offers []*model.Offer
	for rows.Next() {
		var o model.Offer
		err := rows.Scan(
			&o.ID, &o.ChainID, &o.CollectionAddress, &o.TokenID, &o.MakerAddress,
			&o.PaymentToken, &o.Price, &o.Salt, &o.StartTime, &o.EndTime,
			&o.OrderHash, &o.Signature, &o.Status, &o.CreatedAt, &o.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		offers = append(offers, &o)
	}

	return offers, nil
}

// ListByCollection retrieves active offers for a collection (collection offers)
func (r *OfferRepository) ListByCollection(ctx context.Context, chainID int, collectionAddress string, limit, offset int) ([]*model.Offer, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, maker_address,
		       payment_token, price, salt, start_time, end_time,
		       order_hash, signature, status, created_at, updated_at
		FROM offers
		WHERE chain_id = $1
		  AND collection_address = $2
		  AND token_id IS NULL
		  AND status = 'active'
		  AND start_time <= NOW()
		  AND end_time > NOW()
		ORDER BY price DESC
		LIMIT $3 OFFSET $4
	`

	rows, err := r.db.Pool().Query(ctx, query, chainID, collectionAddress, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var offers []*model.Offer
	for rows.Next() {
		var o model.Offer
		err := rows.Scan(
			&o.ID, &o.ChainID, &o.CollectionAddress, &o.TokenID, &o.MakerAddress,
			&o.PaymentToken, &o.Price, &o.Salt, &o.StartTime, &o.EndTime,
			&o.OrderHash, &o.Signature, &o.Status, &o.CreatedAt, &o.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		offers = append(offers, &o)
	}

	return offers, nil
}

// Create creates a new offer
func (r *OfferRepository) Create(ctx context.Context, o *model.Offer) error {
	query := `
		INSERT INTO offers (chain_id, collection_address, token_id, maker_address,
		                   payment_token, price, salt, start_time, end_time,
		                   order_hash, signature, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
		RETURNING id, created_at, updated_at
	`

	return r.db.Pool().QueryRow(ctx, query,
		o.ChainID, o.CollectionAddress, o.TokenID, o.MakerAddress,
		o.PaymentToken, o.Price, o.Salt, o.StartTime, o.EndTime,
		o.OrderHash, o.Signature, o.Status,
	).Scan(&o.ID, &o.CreatedAt, &o.UpdatedAt)
}

// UpdateStatus updates the status of an offer
func (r *OfferRepository) UpdateStatus(ctx context.Context, id, status string) error {
	query := `UPDATE offers SET status = $1, updated_at = NOW() WHERE id = $2`
	_, err := r.db.Pool().Exec(ctx, query, status, id)
	return err
}

// CancelByMaker cancels all active offers by a maker for a specific token
func (r *OfferRepository) CancelByMaker(ctx context.Context, makerAddress string, chainID int, collectionAddress, tokenID string) error {
	query := `
		UPDATE offers
		SET status = 'cancelled', updated_at = NOW()
		WHERE maker_address = $1
		  AND chain_id = $2
		  AND collection_address = $3
		  AND token_id = $4
		  AND status = 'active'
	`
	_, err := r.db.Pool().Exec(ctx, query, makerAddress, chainID, collectionAddress, tokenID)
	return err
}

// GetHighestByToken retrieves the highest active offer for a token
func (r *OfferRepository) GetHighestByToken(ctx context.Context, chainID int, collectionAddress, tokenID string) (*model.Offer, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, maker_address,
		       payment_token, price, salt, start_time, end_time,
		       order_hash, signature, status, created_at, updated_at
		FROM offers
		WHERE chain_id = $1
		  AND collection_address = $2
		  AND token_id = $3
		  AND status = 'active'
		  AND start_time <= NOW()
		  AND end_time > NOW()
		ORDER BY price DESC
		LIMIT 1
	`

	var o model.Offer
	err := r.db.Pool().QueryRow(ctx, query, chainID, collectionAddress, tokenID).Scan(
		&o.ID, &o.ChainID, &o.CollectionAddress, &o.TokenID, &o.MakerAddress,
		&o.PaymentToken, &o.Price, &o.Salt, &o.StartTime, &o.EndTime,
		&o.OrderHash, &o.Signature, &o.Status, &o.CreatedAt, &o.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &o, nil
}
