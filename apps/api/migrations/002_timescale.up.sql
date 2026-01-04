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

-- =============================================================================
-- Continuous Aggregates (materialized views for faster queries)
-- =============================================================================

-- Hourly collection volume
CREATE MATERIALIZED VIEW collection_volume_hourly
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 hour', time) AS bucket,
    chain_id,
    collection_address,
    COUNT(*) as sales_count,
    SUM(price) as volume,
    AVG(price) as avg_price,
    MIN(price) as min_price,
    MAX(price) as max_price
FROM price_history
WHERE event_type = 'sale'
GROUP BY bucket, chain_id, collection_address;

-- Daily collection volume
CREATE MATERIALIZED VIEW collection_volume_daily
WITH (timescaledb.continuous) AS
SELECT
    time_bucket('1 day', time) AS bucket,
    chain_id,
    collection_address,
    COUNT(*) as sales_count,
    SUM(price) as volume,
    AVG(price) as avg_price,
    MIN(price) as min_price,
    MAX(price) as max_price
FROM price_history
WHERE event_type = 'sale'
GROUP BY bucket, chain_id, collection_address;

-- Add refresh policies
SELECT add_continuous_aggregate_policy('collection_volume_hourly',
    start_offset => INTERVAL '3 hours',
    end_offset => INTERVAL '1 hour',
    schedule_interval => INTERVAL '1 hour');

SELECT add_continuous_aggregate_policy('collection_volume_daily',
    start_offset => INTERVAL '3 days',
    end_offset => INTERVAL '1 day',
    schedule_interval => INTERVAL '1 day');

-- =============================================================================
-- Retention Policy (optional, uncomment if needed)
-- =============================================================================
-- Keep detailed price history for 1 year
-- SELECT add_retention_policy('price_history', INTERVAL '1 year');

-- Keep stats history for 2 years
-- SELECT add_retention_policy('collection_stats_history', INTERVAL '2 years');
