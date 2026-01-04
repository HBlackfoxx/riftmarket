-- =============================================================================
-- Migration: 005_verification_status
-- Description: Add verification status to collections for trust/safety
-- =============================================================================

-- Add verification_status column to collections
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'collections' AND column_name = 'verification_status'
    ) THEN
        ALTER TABLE collections ADD COLUMN verification_status VARCHAR(20) NOT NULL DEFAULT 'unverified';
    END IF;
END $$;

-- Add verified_at timestamp
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'collections' AND column_name = 'verified_at'
    ) THEN
        ALTER TABLE collections ADD COLUMN verified_at TIMESTAMPTZ;
    END IF;
END $$;

-- Add verified_by (admin who verified)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'collections' AND column_name = 'verified_by'
    ) THEN
        ALTER TABLE collections ADD COLUMN verified_by VARCHAR(42);
    END IF;
END $$;

-- Add index for filtering by verification status
CREATE INDEX IF NOT EXISTS idx_collections_verification_status
    ON collections(verification_status);

-- Add index for verified collections (most common query)
CREATE INDEX IF NOT EXISTS idx_collections_verified
    ON collections(verification_status)
    WHERE verification_status = 'verified';

-- Comment on column to document valid values
COMMENT ON COLUMN collections.verification_status IS
    'Status: unverified (default), pending (requested), verified (approved), blocked (removed)';
