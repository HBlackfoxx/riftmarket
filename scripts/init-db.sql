-- =============================================================================
-- Riftmarket Database Initialization
-- =============================================================================
-- This script runs automatically when the PostgreSQL container starts for
-- the first time. It sets up extensions and initial configuration.

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- For fuzzy text search
CREATE EXTENSION IF NOT EXISTS "btree_gin";    -- For faster GIN indexes

-- TimescaleDB is already enabled in the timescale/timescaledb image

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE riftmarket TO riftmarket;

-- Log completion
DO $$
BEGIN
    RAISE NOTICE 'Riftmarket database initialized successfully';
END $$;
