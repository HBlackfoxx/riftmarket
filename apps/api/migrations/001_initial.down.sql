-- =============================================================================
-- Riftmarket Database Schema - Rollback Initial Migration
-- =============================================================================

-- Drop triggers first
DROP TRIGGER IF EXISTS offers_updated_at ON offers;
DROP TRIGGER IF EXISTS listings_updated_at ON listings;
DROP TRIGGER IF EXISTS tokens_updated_at ON tokens;
DROP TRIGGER IF EXISTS collections_updated_at ON collections;
DROP TRIGGER IF EXISTS users_updated_at ON users;

DROP FUNCTION IF EXISTS update_updated_at();

-- Drop tables in reverse order of creation (respecting foreign keys)
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS activities;
DROP TABLE IF EXISTS offers;
DROP TABLE IF EXISTS listings;
DROP TABLE IF EXISTS token_traits;
DROP TABLE IF EXISTS tokens;
DROP TABLE IF EXISTS collections;
DROP TABLE IF EXISTS users;
