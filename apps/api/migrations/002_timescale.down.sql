-- =============================================================================
-- Rollback TimescaleDB Hypertables
-- =============================================================================

-- Remove continuous aggregate policies
SELECT remove_continuous_aggregate_policy('collection_volume_hourly', if_exists => true);
SELECT remove_continuous_aggregate_policy('collection_volume_daily', if_exists => true);

-- Drop continuous aggregates
DROP MATERIALIZED VIEW IF EXISTS collection_volume_daily;
DROP MATERIALIZED VIEW IF EXISTS collection_volume_hourly;

-- Drop tables (hypertables)
DROP TABLE IF EXISTS collection_stats_history;
DROP TABLE IF EXISTS price_history;
