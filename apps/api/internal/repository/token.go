package repository

import (
	"context"

	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
)

// TokenRepository handles token data access
type TokenRepository struct {
	db *database.Postgres
}

// NewTokenRepository creates a new token repository
func NewTokenRepository(db *database.Postgres) *TokenRepository {
	return &TokenRepository{db: db}
}

// GetByID retrieves a token by collection address, chain ID, and token ID
func (r *TokenRepository) GetByID(ctx context.Context, chainID int, collectionAddress, tokenID string) (*model.Token, error) {
	query := `
		SELECT t.id, t.chain_id, t.collection_address, t.token_id, t.owner_address,
		       t.name, t.description, t.image_url, t.animation_url, t.metadata_uri,
		       t.rarity_rank, t.rarity_score, t.created_at, t.updated_at
		FROM tokens t
		WHERE t.chain_id = $1 AND t.collection_address = $2 AND t.token_id = $3
	`

	var t model.Token
	err := r.db.Pool().QueryRow(ctx, query, chainID, collectionAddress, tokenID).Scan(
		&t.ID, &t.ChainID, &t.CollectionAddress, &t.TokenID, &t.OwnerAddress,
		&t.Name, &t.Description, &t.ImageURL, &t.AnimationURL, &t.MetadataURI,
		&t.RarityRank, &t.RarityScore, &t.CreatedAt, &t.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &t, nil
}

// ListByCollection retrieves tokens for a collection with pagination
func (r *TokenRepository) ListByCollection(ctx context.Context, chainID int, collectionAddress string, limit, offset int) ([]*model.Token, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, owner_address,
		       name, description, image_url, animation_url, metadata_uri,
		       rarity_rank, rarity_score, created_at, updated_at
		FROM tokens
		WHERE chain_id = $1 AND collection_address = $2
		ORDER BY token_id::numeric
		LIMIT $3 OFFSET $4
	`

	rows, err := r.db.Pool().Query(ctx, query, chainID, collectionAddress, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tokens []*model.Token
	for rows.Next() {
		var t model.Token
		err := rows.Scan(
			&t.ID, &t.ChainID, &t.CollectionAddress, &t.TokenID, &t.OwnerAddress,
			&t.Name, &t.Description, &t.ImageURL, &t.AnimationURL, &t.MetadataURI,
			&t.RarityRank, &t.RarityScore, &t.CreatedAt, &t.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		tokens = append(tokens, &t)
	}

	return tokens, nil
}

// ListByOwner retrieves tokens owned by an address
func (r *TokenRepository) ListByOwner(ctx context.Context, ownerAddress string, limit, offset int) ([]*model.Token, error) {
	query := `
		SELECT id, chain_id, collection_address, token_id, owner_address,
		       name, description, image_url, animation_url, metadata_uri,
		       rarity_rank, rarity_score, created_at, updated_at
		FROM tokens
		WHERE owner_address = $1
		ORDER BY updated_at DESC
		LIMIT $2 OFFSET $3
	`

	rows, err := r.db.Pool().Query(ctx, query, ownerAddress, limit, offset)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var tokens []*model.Token
	for rows.Next() {
		var t model.Token
		err := rows.Scan(
			&t.ID, &t.ChainID, &t.CollectionAddress, &t.TokenID, &t.OwnerAddress,
			&t.Name, &t.Description, &t.ImageURL, &t.AnimationURL, &t.MetadataURI,
			&t.RarityRank, &t.RarityScore, &t.CreatedAt, &t.UpdatedAt,
		)
		if err != nil {
			return nil, err
		}
		tokens = append(tokens, &t)
	}

	return tokens, nil
}
