-- =============================================================================
-- Migration: 005_verification_status (DOWN)
-- Description: Remove verification status from collections
-- =============================================================================

DROP INDEX IF EXISTS idx_collections_verified;
DROP INDEX IF EXISTS idx_collections_verification_status;

ALTER TABLE collections DROP COLUMN IF EXISTS verified_by;
ALTER TABLE collections DROP COLUMN IF EXISTS verified_at;
ALTER TABLE collections DROP COLUMN IF EXISTS verification_status;
