-- =============================================================================
-- Riftmarket Database Schema - Initial Migration
-- =============================================================================

-- Enable extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- =============================================================================
-- Users
-- =============================================================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    address VARCHAR(42) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE,
    bio TEXT,
    avatar_url TEXT,
    banner_url TEXT,
    twitter_handle VARCHAR(50),
    discord_handle VARCHAR(50),
    website_url TEXT,
    nonce UUID NOT NULL DEFAULT uuid_generate_v4(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_address ON users(address);
CREATE INDEX idx_users_username ON users(username);

-- =============================================================================
-- Collections
-- =============================================================================
CREATE TABLE collections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chain_id INTEGER NOT NULL,
    address VARCHAR(42) NOT NULL,
    name VARCHAR(255) NOT NULL,
    symbol VARCHAR(50),
    description TEXT,
    image_url TEXT,
    banner_url TEXT,
    external_url TEXT,
    owner_address VARCHAR(42),
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    floor_price NUMERIC(78, 0),
    total_volume NUMERIC(78, 0),
    owner_count INTEGER DEFAULT 0,
    token_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(chain_id, address)
);

CREATE INDEX idx_collections_chain_address ON collections(chain_id, address);
CREATE INDEX idx_collections_name ON collections USING gin(name gin_trgm_ops);
CREATE INDEX idx_collections_verified ON collections(is_verified);
CREATE INDEX idx_collections_volume ON collections(total_volume DESC NULLS LAST);
CREATE INDEX idx_collections_floor ON collections(floor_price ASC NULLS LAST);

-- =============================================================================
-- Tokens
-- =============================================================================
CREATE TABLE tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chain_id INTEGER NOT NULL,
    collection_address VARCHAR(42) NOT NULL,
    token_id VARCHAR(78) NOT NULL,
    owner_address VARCHAR(42) NOT NULL,
    name VARCHAR(255),
    description TEXT,
    image_url TEXT,
    animation_url TEXT,
    metadata_uri TEXT,
    rarity_rank INTEGER,
    rarity_score DECIMAL(10, 4),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(chain_id, collection_address, token_id)
);

CREATE INDEX idx_tokens_chain_collection ON tokens(chain_id, collection_address);
CREATE INDEX idx_tokens_owner ON tokens(owner_address);
CREATE INDEX idx_tokens_name ON tokens USING gin(name gin_trgm_ops);
CREATE INDEX idx_tokens_rarity ON tokens(rarity_rank ASC NULLS LAST);

-- =============================================================================
-- Token Traits
-- =============================================================================
CREATE TABLE token_traits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    token_id UUID NOT NULL REFERENCES tokens(id) ON DELETE CASCADE,
    trait_type VARCHAR(100) NOT NULL,
    value TEXT NOT NULL,
    display_type VARCHAR(50),
    trait_count INTEGER,
    trait_percentage DECIMAL(5, 2),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_token_traits_token ON token_traits(token_id);
CREATE INDEX idx_token_traits_type_value ON token_traits(trait_type, value);

-- =============================================================================
-- Listings
-- =============================================================================
CREATE TABLE listings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chain_id INTEGER NOT NULL,
    collection_address VARCHAR(42) NOT NULL,
    token_id VARCHAR(78) NOT NULL,
    maker_address VARCHAR(42) NOT NULL,
    taker_address VARCHAR(42),
    payment_token VARCHAR(42) NOT NULL,
    price NUMERIC(78, 0) NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    order_hash VARCHAR(66) UNIQUE NOT NULL,
    signature TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_listings_token ON listings(chain_id, collection_address, token_id);
CREATE INDEX idx_listings_maker ON listings(maker_address);
CREATE INDEX idx_listings_status ON listings(status);
CREATE INDEX idx_listings_active ON listings(chain_id, collection_address, status, price)
    WHERE status = 'active';
CREATE INDEX idx_listings_expiry ON listings(end_time) WHERE status = 'active';

-- =============================================================================
-- Offers
-- =============================================================================
CREATE TABLE offers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chain_id INTEGER NOT NULL,
    collection_address VARCHAR(42) NOT NULL,
    token_id VARCHAR(78),  -- NULL for collection offers
    maker_address VARCHAR(42) NOT NULL,
    payment_token VARCHAR(42) NOT NULL,
    price NUMERIC(78, 0) NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    order_hash VARCHAR(66) UNIQUE NOT NULL,
    signature TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_offers_token ON offers(chain_id, collection_address, token_id);
CREATE INDEX idx_offers_collection ON offers(chain_id, collection_address) WHERE token_id IS NULL;
CREATE INDEX idx_offers_maker ON offers(maker_address);
CREATE INDEX idx_offers_status ON offers(status);
CREATE INDEX idx_offers_active ON offers(chain_id, collection_address, token_id, status, price DESC)
    WHERE status = 'active';

-- =============================================================================
-- Activity
-- =============================================================================
CREATE TABLE activities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chain_id INTEGER NOT NULL,
    collection_address VARCHAR(42) NOT NULL,
    token_id VARCHAR(78) NOT NULL,
    type VARCHAR(20) NOT NULL,  -- sale, listing, offer, transfer, mint
    from_address VARCHAR(42) NOT NULL,
    to_address VARCHAR(42),
    price NUMERIC(78, 0),
    payment_token VARCHAR(42),
    tx_hash VARCHAR(66),
    block_number BIGINT,
    timestamp TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_activities_token ON activities(chain_id, collection_address, token_id);
CREATE INDEX idx_activities_collection ON activities(chain_id, collection_address);
CREATE INDEX idx_activities_type ON activities(type);
CREATE INDEX idx_activities_timestamp ON activities(timestamp DESC);
CREATE INDEX idx_activities_from ON activities(from_address);
CREATE INDEX idx_activities_to ON activities(to_address);

-- =============================================================================
-- Sessions (for SIWE auth)
-- =============================================================================
CREATE TABLE sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_address VARCHAR(42) NOT NULL REFERENCES users(address) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_sessions_user ON sessions(user_address);
CREATE INDEX idx_sessions_expires ON sessions(expires_at);

-- =============================================================================
-- Triggers
-- =============================================================================

-- Auto-update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER collections_updated_at
    BEFORE UPDATE ON collections
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER tokens_updated_at
    BEFORE UPDATE ON tokens
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER listings_updated_at
    BEFORE UPDATE ON listings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER offers_updated_at
    BEFORE UPDATE ON offers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();
