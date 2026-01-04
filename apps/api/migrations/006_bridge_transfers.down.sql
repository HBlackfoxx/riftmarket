-- Rollback Bridge Transfers Migration

DROP TRIGGER IF EXISTS trigger_bridge_transfers_updated_at ON bridge_transfers;
DROP FUNCTION IF EXISTS update_bridge_transfers_updated_at();

DROP TABLE IF EXISTS bridge_collection_mappings;
DROP TABLE IF EXISTS bridge_transfers;
