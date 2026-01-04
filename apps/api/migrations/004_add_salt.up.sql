-- Add salt column to listings and offers for EIP-712 order uniqueness
-- Salt is a 32-byte value stored as hex string (66 chars with 0x prefix, up to 78 for uint256)

ALTER TABLE listings ADD COLUMN salt VARCHAR(78) NOT NULL DEFAULT '0x0';
ALTER TABLE offers ADD COLUMN salt VARCHAR(78) NOT NULL DEFAULT '0x0';

-- Remove default after adding to allow proper validation on new inserts
ALTER TABLE listings ALTER COLUMN salt DROP DEFAULT;
ALTER TABLE offers ALTER COLUMN salt DROP DEFAULT;
