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
		       floor_price, total_volume, owner_count, token_count,
		       created_at, updated_at
		FROM collections
		WHERE chain_id = $1 AND address = $2
	`

	var c model.Collection
	err := r.db.Pool().QueryRow(ctx, query, chainID, address).Scan(
		&c.ID, &c.ChainID, &c.Address, &c.Name, &c.Symbol, &c.Description,
		&c.ImageURL, &c.BannerURL, &c.ExternalURL, &c.OwnerAddress, &c.IsVerified,
		&c.FloorPrice, &c.TotalVolume, &c.OwnerCount, &c.TokenCount,
		&c.CreatedAt, &c.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &c, nil
}

// List retrieves collections with pagination
func (r *CollectionRepository) List(ctx context.Context, limit, offset int) ([]*model.Collection, error) {
	query := `
		SELECT id, chain_id, address, name, symbol, description, image_url,
		       banner_url, external_url, owner_address, is_verified,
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
			&c.FloorPrice, &c.TotalVolume, &c.OwnerCount, &c.TokenCount,
			&c.CreatedAt, &c.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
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
