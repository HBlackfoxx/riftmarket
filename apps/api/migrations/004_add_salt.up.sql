-- Add salt column to listings and offers for EIP-712 order uniqueness
-- Salt is a 32-byte value stored as hex string (66 chars with 0x prefix, up to 78 for uint256)

-- Add salt to listings if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'listings' AND column_name = 'salt'
    ) THEN
        ALTER TABLE listings ADD COLUMN salt VARCHAR(78) NOT NULL DEFAULT '0x0';
        ALTER TABLE listings ALTER COLUMN salt DROP DEFAULT;
    END IF;
END $$;

-- Add salt to offers if not exists
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_name = 'offers' AND column_name = 'salt'
    ) THEN
        ALTER TABLE offers ADD COLUMN salt VARCHAR(78) NOT NULL DEFAULT '0x0';
        ALTER TABLE offers ALTER COLUMN salt DROP DEFAULT;
    END IF;
END $$;
