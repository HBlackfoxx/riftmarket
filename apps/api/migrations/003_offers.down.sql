-- =============================================================================
-- Migration: 003_offers (rollback)
-- =============================================================================

-- Drop offers table and related objects
DROP TRIGGER IF EXISTS offers_updated_at ON offers;
DROP INDEX IF EXISTS idx_offers_active_by_price;
DROP INDEX IF EXISTS idx_offers_order_hash;
DROP INDEX IF EXISTS idx_offers_expiry;
DROP INDEX IF EXISTS idx_offers_status;
DROP INDEX IF EXISTS idx_offers_maker;
DROP INDEX IF EXISTS idx_offers_token;
DROP TABLE IF EXISTS offers;

-- Remove added columns from listings
ALTER TABLE listings DROP COLUMN IF EXISTS signature;
ALTER TABLE listings DROP COLUMN IF EXISTS order_hash;
ALTER TABLE listings DROP COLUMN IF EXISTS salt;
