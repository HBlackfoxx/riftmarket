-- Bridge Transfers Migration
-- Tracks cross-chain NFT transfers via LayerZero

-- Bridge transfers table
CREATE TABLE IF NOT EXISTS bridge_transfers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Chain info
    source_chain_id INTEGER NOT NULL,
    dest_chain_id INTEGER NOT NULL,

    -- NFT info
    collection_address VARCHAR(42) NOT NULL,
    token_id VARCHAR(78) NOT NULL,

    -- Participants
    sender_address VARCHAR(42) NOT NULL,
    receiver_address VARCHAR(42) NOT NULL,

    -- LayerZero message tracking
    lz_guid VARCHAR(66),              -- LayerZero message GUID
    source_tx_hash VARCHAR(66),       -- Transaction hash on source chain
    dest_tx_hash VARCHAR(66),         -- Transaction hash on destination chain (when received)

    -- Status tracking
    -- pending: transfer initiated, waiting for LZ confirmation
    -- sent: message sent via LayerZero
    -- delivered: message delivered to destination
    -- completed: NFT minted/unlocked on destination
    -- failed: transfer failed
    status VARCHAR(20) NOT NULL DEFAULT 'pending',

    -- Fee info
    native_fee VARCHAR(78),           -- Fee paid in native token

    -- Error tracking
    error_message TEXT,

    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ
);

-- Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_bridge_transfers_sender ON bridge_transfers(sender_address);
CREATE INDEX IF NOT EXISTS idx_bridge_transfers_receiver ON bridge_transfers(receiver_address);
CREATE INDEX IF NOT EXISTS idx_bridge_transfers_status ON bridge_transfers(status);
CREATE INDEX IF NOT EXISTS idx_bridge_transfers_lz_guid ON bridge_transfers(lz_guid);
CREATE INDEX IF NOT EXISTS idx_bridge_transfers_source_chain ON bridge_transfers(source_chain_id);
CREATE INDEX IF NOT EXISTS idx_bridge_transfers_dest_chain ON bridge_transfers(dest_chain_id);
CREATE INDEX IF NOT EXISTS idx_bridge_transfers_collection ON bridge_transfers(collection_address);
CREATE INDEX IF NOT EXISTS idx_bridge_transfers_created ON bridge_transfers(created_at DESC);

-- Trigger to update updated_at
CREATE OR REPLACE FUNCTION update_bridge_transfers_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_bridge_transfers_updated_at ON bridge_transfers;
CREATE TRIGGER trigger_bridge_transfers_updated_at
    BEFORE UPDATE ON bridge_transfers
    FOR EACH ROW
    EXECUTE FUNCTION update_bridge_transfers_updated_at();

-- Bridge collection mappings table (which collections are bridgeable where)
CREATE TABLE IF NOT EXISTS bridge_collection_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- Original collection info
    original_chain_id INTEGER NOT NULL,
    original_collection VARCHAR(42) NOT NULL,

    -- Wrapped collection info
    wrapped_chain_id INTEGER NOT NULL,
    wrapped_collection VARCHAR(42) NOT NULL,

    -- Status
    is_active BOOLEAN NOT NULL DEFAULT true,

    -- Timestamps
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    -- Unique constraint: one wrapped collection per original+destination pair
    UNIQUE(original_chain_id, original_collection, wrapped_chain_id)
);

CREATE INDEX IF NOT EXISTS idx_bridge_mappings_original ON bridge_collection_mappings(original_chain_id, original_collection);
CREATE INDEX IF NOT EXISTS idx_bridge_mappings_wrapped ON bridge_collection_mappings(wrapped_chain_id, wrapped_collection);
CREATE INDEX IF NOT EXISTS idx_bridge_mappings_active ON bridge_collection_mappings(is_active) WHERE is_active = true;
