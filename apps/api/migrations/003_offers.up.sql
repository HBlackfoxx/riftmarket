-- =============================================================================
-- Migration: 003_offers
-- Description: Create offers table for NFT purchase offers
-- =============================================================================

-- Offers table
CREATE TABLE IF NOT EXISTS offers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    chain_id INTEGER NOT NULL,
    collection_address VARCHAR(42) NOT NULL,
    token_id VARCHAR(78) NOT NULL,
    maker_address VARCHAR(42) NOT NULL,
    payment_token VARCHAR(42) NOT NULL DEFAULT '0x0000000000000000000000000000000000000000',
    price NUMERIC(78, 0) NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    order_hash VARCHAR(66) NOT NULL UNIQUE,
    signature TEXT NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Foreign key to users (maker must exist)
    CONSTRAINT fk_offers_maker FOREIGN KEY (maker_address)
        REFERENCES users(address) ON DELETE CASCADE
);

-- Indexes for common queries
CREATE INDEX idx_offers_token ON offers(chain_id, collection_address, token_id);
CREATE INDEX idx_offers_maker ON offers(maker_address);
CREATE INDEX idx_offers_status ON offers(status) WHERE status = 'active';
CREATE INDEX idx_offers_expiry ON offers(end_time) WHERE status = 'active';
CREATE INDEX idx_offers_order_hash ON offers(order_hash);

-- Composite index for active offers on a token sorted by price (highest first)
CREATE INDEX idx_offers_active_by_price ON offers(chain_id, collection_address, token_id, price DESC)
    WHERE status = 'active';

-- Trigger to update updated_at on changes
CREATE TRIGGER offers_updated_at
    BEFORE UPDATE ON offers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Add signature column to listings if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'listings' AND column_name = 'signature'
    ) THEN
        ALTER TABLE listings ADD COLUMN signature TEXT;
    END IF;
END $$;

-- Add order_hash column to listings if not exists (for EIP-712 signed orders)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'listings' AND column_name = 'order_hash'
    ) THEN
        ALTER TABLE listings ADD COLUMN order_hash VARCHAR(66);
        CREATE UNIQUE INDEX idx_listings_order_hash ON listings(order_hash) WHERE order_hash IS NOT NULL;
    END IF;
END $$;

-- Add salt column to listings if not exists (for order uniqueness)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'listings' AND column_name = 'salt'
    ) THEN
        ALTER TABLE listings ADD COLUMN salt VARCHAR(78);
    END IF;
END $$;
