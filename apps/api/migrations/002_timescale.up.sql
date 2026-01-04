-- =============================================================================
-- TimescaleDB Hypertables for Time-Series Data
-- =============================================================================

-- Enable TimescaleDB extension (should already be enabled in Docker image)
CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE;

-- =============================================================================
-- Price History (for charts)
-- =============================================================================
CREATE TABLE price_history (
    time TIMESTAMPTZ NOT NULL,
    chain_id INTEGER NOT NULL,
    collection_address VARCHAR(42) NOT NULL,
    token_id VARCHAR(78),  -- NULL for collection-level prices
    price NUMERIC(78, 0) NOT NULL,
    price_usd DECIMAL(20, 2),
    event_type VARCHAR(20) NOT NULL,  -- sale, listing
    tx_hash VARCHAR(66)
);

-- Convert to hypertable
SELECT create_hypertable('price_history', 'time');

-- Indexes
CREATE INDEX idx_price_history_token ON price_history(chain_id, collection_address, token_id, time DESC);
CREATE INDEX idx_price_history_collection ON price_history(chain_id, collection_address, time DESC);

-- =============================================================================
-- Collection Stats History (for volume charts)
-- =============================================================================
CREATE TABLE collection_stats_history (
    time TIMESTAMPTZ NOT NULL,
    chain_id INTEGER NOT NULL,
    collection_address VARCHAR(42) NOT NULL,
    floor_price NUMERIC(78, 0),
    floor_price_usd DECIMAL(20, 2),
    volume_24h NUMERIC(78, 0),
    volume_24h_usd DECIMAL(20, 2),
    sales_24h INTEGER,
    listings_count INTEGER,
    owner_count INTEGER
);

-- Convert to hypertable
SELECT create_hypertable('collection_stats_history', 'time');

-- Indexes
CREATE INDEX idx_stats_history_collection ON collection_stats_history(chain_id, collection_address, time DESC);
