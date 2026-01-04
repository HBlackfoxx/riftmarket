package repository

import (
	"context"

	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
)

// ListingRepository handles listing data access
type ListingRepository struct {
	db *database.Postgres
}

// NewListingRepository creates a new listing repository
func NewListingRepository(db *database.Postgres) *ListingRepository {
	return &ListingRepository{db: db}
}

// GetByID retrieves a listing by ID
func (r *ListingRepository) GetByID(ctx context.Context, id string) (*model.Listing, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, maker_address,
		       taker_address, payment_token, price, salt, start_time, end_time,
		       order_hash, signature, status, created_at, updated_at
		FROM listings
		WHERE id = $1
	`

	var l model.Listing
	err := r.db.Pool().QueryRow(ctx, query, id).Scan(
		&l.ID, &l.ChainID, &l.CollectionAddress, &l.TokenID, &l.MakerAddress,
		&l.TakerAddress, &l.PaymentToken, &l.Price, &l.Salt, &l.StartTime, &l.EndTime,
		&l.OrderHash, &l.Signature, &l.Status, &l.CreatedAt, &l.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &l, nil
}

// GetActiveByToken retrieves active listing for a token
func (r *ListingRepository) GetActiveByToken(ctx context.Context, chainID int, collectionAddress, tokenID string) (*model.Listing, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, maker_address,
		       taker_address, payment_token, price, salt, start_time, end_time,
		       order_hash, signature, status, created_at, updated_at
		FROM listings
		WHERE chain_id = $1
		  AND collection_address = $2
		  AND token_id = $3
		  AND status = 'active'
		  AND start_time <= NOW()
		  AND end_time > NOW()
		ORDER BY price ASC
		LIMIT 1
	`

	var l model.Listing
	err := r.db.Pool().QueryRow(ctx, query, chainID, collectionAddress, tokenID).Scan(
		&l.ID, &l.ChainID, &l.CollectionAddress, &l.TokenID, &l.MakerAddress,
		&l.TakerAddress, &l.PaymentToken, &l.Price, &l.Salt, &l.StartTime, &l.EndTime,
		&l.OrderHash, &l.Signature, &l.Status, &l.CreatedAt, &l.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &l, nil
}

// ListByCollection retrieves active listings for a collection
func (r *ListingRepository) ListByCollection(ctx context.Context, chainID int, collectionAddress string, limit, offset int) ([]*model.Listing, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, maker_address,
		       taker_address, payment_token, price, salt, start_time, end_time,
		       order_hash, signature, status, created_at, updated_at
		FROM listings
		WHERE chain_id = $1
		  AND collection_address = $2
		  AND status = 'active'
		  AND start_time <= NOW()
		  AND end_time > NOW()
		ORDER BY price ASC
		LIMIT $3 OFFSET $4
	`

	rows, err := r.db.Pool().Query(ctx, query, chainID, collectionAddress, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var listings []*model.Listing
	for rows.Next() {
		var l model.Listing
		err := rows.Scan(
			&l.ID, &l.ChainID, &l.CollectionAddress, &l.TokenID, &l.MakerAddress,
			&l.TakerAddress, &l.PaymentToken, &l.Price, &l.Salt, &l.StartTime, &l.EndTime,
			&l.OrderHash, &l.Signature, &l.Status, &l.CreatedAt, &l.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		listings = append(listings, &l)
	}

	return listings, nil
}

// Create creates a new listing
func (r *ListingRepository) Create(ctx context.Context, l *model.Listing) error {
	query := `
		INSERT INTO listings (chain_id, collection_address, token_id, maker_address,
		                     taker_address, payment_token, price, salt, start_time, end_time,
		                     order_hash, signature, status)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
		RETURNING id, created_at, updated_at
	`

	return r.db.Pool().QueryRow(ctx, query,
		l.ChainID, l.CollectionAddress, l.TokenID, l.MakerAddress,
		l.TakerAddress, l.PaymentToken, l.Price, l.Salt, l.StartTime, l.EndTime,
		l.OrderHash, l.Signature, l.Status,
	).Scan(&l.ID, &l.CreatedAt, &l.UpdatedAt)
}

// UpdateStatus updates the status of a listing
func (r *ListingRepository) UpdateStatus(ctx context.Context, id, status string) error {
	query := `UPDATE listings SET status = $1, updated_at = NOW() WHERE id = $2`
	_, err := r.db.Pool().Exec(ctx, query, status, id)
	return err
}
