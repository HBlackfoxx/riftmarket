-- Remove salt column from listings and offers

ALTER TABLE listings DROP COLUMN salt;
ALTER TABLE offers DROP COLUMN salt;
