package repository

import (
	"context"

	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
)

// CollectionRepository handles collection data access
type CollectionRepository struct {
	db *database.Postgres
}

// NewCollectionRepository creates a new collection repository
func NewCollectionRepository(db *database.Postgres) *CollectionRepository {
	return &CollectionRepository{db: db}
}

// GetByAddress retrieves a collection by contract address and chain ID
func (r *CollectionRepository) GetByAddress(ctx context.Context, chainID int, address string) (*model.Collection, error) {
	query := `
		SELECT id, chain_id, address, name, symbol, description, image_url,
		       banner_url, external_url, owner_address, is_verified,
		       COALESCE(verification_status, 'unverified') as verification_status,
		       verified_at, verified_by,
		       floor_price, total_volume, owner_count, token_count,
		       created_at, updated_at
		FROM collections
		WHERE chain_id = $1 AND address = $2
	`

	var c model.Collection
	err := r.db.Pool().QueryRow(ctx, query, chainID, address).Scan(
		&c.ID, &c.ChainID, &c.Address, &c.Name, &c.Symbol, &c.Description,
		&c.ImageURL, &c.BannerURL, &c.ExternalURL, &c.OwnerAddress, &c.IsVerified,
		&c.VerificationStatus, &c.VerifiedAt, &c.VerifiedBy,
		&c.FloorPrice, &c.TotalVolume, &c.OwnerCount, &c.TokenCount,
		&c.CreatedAt, &c.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	// Compute IsVerified from verification_status
	c.IsVerified = c.VerificationStatus == "verified"

	return &c, nil
}

// List retrieves collections with pagination
func (r *CollectionRepository) List(ctx context.Context, limit, offset int) ([]*model.Collection, error) {
	query := `
		SELECT id, chain_id, address, name, symbol, description, image_url,
		       banner_url, external_url, owner_address, is_verified,
		       COALESCE(verification_status, 'unverified') as verification_status,
		       verified_at, verified_by,
		       floor_price, total_volume, owner_count, token_count,
		       created_at, updated_at
		FROM collections
		ORDER BY total_volume DESC NULLS LAST, created_at DESC
		LIMIT $1 OFFSET $2
	`

	rows, err := r.db.Pool().Query(ctx, query, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var collections []*model.Collection
	for rows.Next() {
		var c model.Collection
		err := rows.Scan(
			&c.ID, &c.ChainID, &c.Address, &c.Name, &c.Symbol, &c.Description,
			&c.ImageURL, &c.BannerURL, &c.ExternalURL, &c.OwnerAddress, &c.IsVerified,
			&c.VerificationStatus, &c.VerifiedAt, &c.VerifiedBy,
			&c.FloorPrice, &c.TotalVolume, &c.OwnerCount, &c.TokenCount,
			&c.CreatedAt, &c.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		// Compute IsVerified from verification_status
		c.IsVerified = c.VerificationStatus == "verified"
		collections = append(collections, &c)
	}

	return collections, nil
}

// Create creates a new collection
func (r *CollectionRepository) Create(ctx context.Context, c *model.Collection) error {
	query := `
		INSERT INTO collections (chain_id, address, name, symbol, description,
		                        image_url, banner_url, external_url, owner_address)
		VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
		RETURNING id, created_at, updated_at
	`

	return r.db.Pool().QueryRow(ctx, query,
		c.ChainID, c.Address, c.Name, c.Symbol, c.Description,
		c.ImageURL, c.BannerURL, c.ExternalURL, c.OwnerAddress,
	).Scan(&c.ID, &c.CreatedAt, &c.UpdatedAt)
}

// UpdateStats updates collection statistics
func (r *CollectionRepository) UpdateStats(ctx context.Context, chainID int, address string) error {
	query := `
		UPDATE collections
		SET
			floor_price = (
				SELECT MIN(price::numeric)
				FROM listings
				WHERE chain_id = $1
				  AND collection_address = $2
				  AND status = 'active'
				  AND expiration_time > NOW()
			),
			token_count = (
				SELECT COUNT(DISTINCT token_id)
				FROM tokens
				WHERE chain_id = $1
				  AND collection_address = $2
			),
			owner_count = (
				SELECT COUNT(DISTINCT owner_address)
				FROM tokens
				WHERE chain_id = $1
				  AND collection_address = $2
			),
			updated_at = NOW()
		WHERE chain_id = $1 AND address = $2
	`

	_, err := r.db.Pool().Exec(ctx, query, chainID, address)
	return err
}

// IncrementVolume adds to the total volume when a sale occurs
func (r *CollectionRepository) IncrementVolume(ctx context.Context, chainID int, address string, amount string) error {
	query := `
		UPDATE collections
		SET total_volume = COALESCE(total_volume, '0')::numeric + $3::numeric,
		    updated_at = NOW()
		WHERE chain_id = $1 AND address = $2
	`

	_, err := r.db.Pool().Exec(ctx, query, chainID, address, amount)
	return err
}

// GetStats retrieves just the stats for a collection
func (r *CollectionRepository) GetStats(ctx context.Context, chainID int, address string) (*CollectionStats, error) {
	query := `
		SELECT
			COALESCE(floor_price, '0') as floor_price,
			COALESCE(total_volume, '0') as total_volume,
			COALESCE(owner_count, 0) as owner_count,
			COALESCE(token_count, 0) as token_count,
			(SELECT COUNT(*) FROM listings
			 WHERE chain_id = $1 AND collection_address = $2 AND status = 'active' AND expiration_time > NOW()) as active_listings
		FROM collections
		WHERE chain_id = $1 AND address = $2
	`

	var stats CollectionStats
	err := r.db.Pool().QueryRow(ctx, query, chainID, address).Scan(
		&stats.FloorPrice,
		&stats.TotalVolume,
		&stats.OwnerCount,
		&stats.TokenCount,
		&stats.ActiveListings,
	)
	if err != nil {
		return nil, err
	}

	return &stats, nil
}

// CollectionStats holds computed collection statistics
type CollectionStats struct {
	FloorPrice     string `json:"floorPrice"`
	TotalVolume    string `json:"totalVolume"`
	OwnerCount     int    `json:"ownerCount"`
	TokenCount     int    `json:"tokenCount"`
	ActiveListings int    `json:"activeListings"`
}

// UpdateVerificationStatus updates a collection's verification status
func (r *CollectionRepository) UpdateVerificationStatus(ctx context.Context, chainID int, address string, status string, verifiedBy string) error {
	query := `
		UPDATE collections
		SET verification_status = $3,
		    verified_at = CASE WHEN $3 = 'verified' THEN NOW() ELSE verified_at END,
		    verified_by = CASE WHEN $3 = 'verified' THEN $4 ELSE verified_by END,
		    updated_at = NOW()
		WHERE chain_id = $1 AND address = $2
	`

	_, err := r.db.Pool().Exec(ctx, query, chainID, address, status, verifiedBy)
	return err
}

// ListByVerificationStatus retrieves collections filtered by verification status
func (r *CollectionRepository) ListByVerificationStatus(ctx context.Context, status string, limit, offset int) ([]*model.Collection, error) {
	query := `
		SELECT id, chain_id, address, name, symbol, description, image_url,
		       banner_url, external_url, owner_address, is_verified,
		       COALESCE(verification_status, 'unverified') as verification_status,
		       verified_at, verified_by,
		       floor_price, total_volume, owner_count, token_count,
		       created_at, updated_at
		FROM collections
		WHERE verification_status = $1
		ORDER BY total_volume DESC NULLS LAST, created_at DESC
		LIMIT $2 OFFSET $3
	`

	rows, err := r.db.Pool().Query(ctx, query, status, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var collections []*model.Collection
	for rows.Next() {
		var c model.Collection
		err := rows.Scan(
			&c.ID, &c.ChainID, &c.Address, &c.Name, &c.Symbol, &c.Description,
			&c.ImageURL, &c.BannerURL, &c.ExternalURL, &c.OwnerAddress, &c.IsVerified,
			&c.VerificationStatus, &c.VerifiedAt, &c.VerifiedBy,
			&c.FloorPrice, &c.TotalVolume, &c.OwnerCount, &c.TokenCount,
			&c.CreatedAt, &c.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		c.IsVerified = c.VerificationStatus == "verified"
		collections = append(collections, &c)
	}

	return collections, nil
}
