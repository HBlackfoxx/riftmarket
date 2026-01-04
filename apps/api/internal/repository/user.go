package repository

import (
	"context"

	"github.com/riftmarket/api/internal/database"
	"github.com/riftmarket/api/internal/model"
)

// UserRepository handles user data access
type UserRepository struct {
	db *database.Postgres
}

// NewUserRepository creates a new user repository
func NewUserRepository(db *database.Postgres) *UserRepository {
	return &UserRepository{db: db}
}

// GetByAddress retrieves a user by wallet address
func (r *UserRepository) GetByAddress(ctx context.Context, address string) (*model.User, error) {
	query := `
		SELECT id, address, username, bio, avatar_url, banner_url,
		       twitter_handle, discord_handle, website_url,
		       nonce, created_at, updated_at
		FROM users
		WHERE address = $1
	`

	var u model.User
	err := r.db.Pool().QueryRow(ctx, query, address).Scan(
		&u.ID, &u.Address, &u.Username, &u.Bio, &u.AvatarURL, &u.BannerURL,
		&u.TwitterHandle, &u.DiscordHandle, &u.WebsiteURL,
		&u.Nonce, &u.CreatedAt, &u.UpdatedAt,
	)
	if err != nil {
		return nil, err
	}

	return &u, nil
}

// GetOrCreate retrieves a user or creates one if not exists
func (r *UserRepository) GetOrCreate(ctx context.Context, address string) (*model.User, error) {
	user, err := r.GetByAddress(ctx, address)
	if err == nil {
		return user, nil
	}

	// Create new user
	user = &model.User{
		Address: address,
	}

	query := `
		INSERT INTO users (address, nonce)
		VALUES ($1, gen_random_uuid())
		ON CONFLICT (address) DO NOTHING
		RETURNING id, address, username, bio, avatar_url, banner_url,
		          twitter_handle, discord_handle, website_url,
		          nonce, created_at, updated_at
	`

	err = r.db.Pool().QueryRow(ctx, query, address).Scan(
		&user.ID, &user.Address, &user.Username, &user.Bio, &user.AvatarURL, &user.BannerURL,
		&user.TwitterHandle, &user.DiscordHandle, &user.WebsiteURL,
		&user.Nonce, &user.CreatedAt, &user.UpdatedAt,
	)
	if err != nil {
		// If insert failed due to race condition, try to get again
		return r.GetByAddress(ctx, address)
	}

	return user, nil
}

// UpdateNonce updates the user's nonce (for SIWE)
func (r *UserRepository) UpdateNonce(ctx context.Context, address string) (string, error) {
	query := `
		UPDATE users
		SET nonce = gen_random_uuid(), updated_at = NOW()
		WHERE address = $1
		RETURNING nonce
	`

	var nonce string
	err := r.db.Pool().QueryRow(ctx, query, address).Scan(&nonce)
	return nonce, err
}

// Update updates a user's profile
func (r *UserRepository) Update(ctx context.Context, u *model.User) error {
	query := `
		UPDATE users
		SET username = $1, bio = $2, avatar_url = $3, banner_url = $4,
		    twitter_handle = $5, discord_handle = $6, website_url = $7,
		    updated_at = NOW()
		WHERE address = $8
	`

	_, err := r.db.Pool().Exec(ctx, query,
		u.Username, u.Bio, u.AvatarURL, u.BannerURL,
		u.TwitterHandle, u.DiscordHandle, u.WebsiteURL,
		u.Address,
	)
	return err
}
