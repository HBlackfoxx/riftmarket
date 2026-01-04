# PHASE-3-PLAN.md - Cross-Chain

> Started: January 2026

---

## Overview

**Goal:** Enable NFT transfers between chains using LayerZero v2
**Deliverable:** Users can bridge NFTs between Ethereum, Base, and other L2s
**Duration:** Phase 3

---

## Prerequisites (from Phase 2)

- [x] Marketplace contract deployed
- [x] EIP-712 signed order flow working
- [x] Multi-chain config in `config/chains.ts`
- [x] Ponder indexer with multi-chain support
- [x] Frontend trading UI complete
- [x] Alchemy NFT API integration

---

## Architecture

### Cross-Chain Flow

```
User on Ethereum                    User on Base
      |                                  |
      v                                  v
[1] Lock NFT in Bridge  ----LZ---->  [2] Mint wrapped NFT
      |                                  |
[3] Burn wrapped NFT    <---LZ-----  [4] Unlock original NFT
```

### Components

| Component | Description |
|-----------|-------------|
| `ONFTBridge.sol` | LayerZero ONFT adapter for lock-and-mint |
| `WrappedNFT.sol` | ERC721 for wrapped tokens on destination chain |
| `BridgeRegistry.sol` | Maps original <-> wrapped token addresses |
| `bridge` service | Go service for tracking transfers |
| Bridge UI | Chain selector, transfer form, status tracker |

---

## Tasks

### Smart Contracts

- [x] Install LayerZero v2 dependencies
  ```bash
  cd packages/contracts
  forge install LayerZero-Labs/devtools
  forge install LayerZero-Labs/oapp
  ```

- [x] Create `src/bridge/ONFTBridge.sol`
  - Inherits from LayerZero OApp
  - Lock NFT on source chain
  - Send cross-chain message
  - Emit `NFTLocked` event

- [x] Create `src/bridge/WrappedNFT.sol`
  - ERC721 for wrapped tokens
  - Only bridge can mint/burn
  - Store original chain + collection + tokenId

- [x] Create `src/bridge/BridgeRegistry.sol`
  - Map original collection -> wrapped collection per chain
  - Admin functions to register new collections
  - View functions to look up mappings

- [x] Create `src/bridge/interfaces/`
  - `IONFTBridge.sol`
  - `IWrappedNFT.sol`
  - `IBridgeRegistry.sol`

- [ ] Write Foundry tests
  - `test/bridge/ONFTBridge.t.sol`
  - `test/bridge/WrappedNFT.t.sol`
  - Mock LayerZero endpoint for testing

- [ ] Deploy scripts
  - `script/DeployBridge.s.sol`
  - Deploy to Sepolia + Base Sepolia first

### Database

- [x] Create migration `006_bridge_transfers.up.sql`
  ```sql
  CREATE TABLE bridge_transfers (
    id UUID PRIMARY KEY,
    source_chain_id INTEGER NOT NULL,
    dest_chain_id INTEGER NOT NULL,
    collection_address VARCHAR(42) NOT NULL,
    token_id VARCHAR(78) NOT NULL,
    sender_address VARCHAR(42) NOT NULL,
    receiver_address VARCHAR(42) NOT NULL,
    lz_message_hash VARCHAR(66),
    source_tx_hash VARCHAR(66),
    dest_tx_hash VARCHAR(66),
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
  );

  CREATE INDEX idx_transfers_sender ON bridge_transfers(sender_address);
  CREATE INDEX idx_transfers_status ON bridge_transfers(status);
  ```

- [x] Create migration `006_bridge_transfers.down.sql`

### Backend - Model & Repository

- [x] Add `BridgeTransfer` model to `internal/model/model.go`
  ```go
  type BridgeTransfer struct {
    ID                string
    SourceChainID     int
    DestChainID       int
    CollectionAddress string
    TokenID           string
    SenderAddress     string
    ReceiverAddress   string
    LZMessageHash     sql.NullString
    SourceTxHash      sql.NullString
    DestTxHash        sql.NullString
    Status            string // pending, sent, delivered, completed, failed
    CreatedAt         time.Time
    UpdatedAt         time.Time
  }
  ```

- [x] Create `internal/repository/bridge.go`
  - `Create(transfer *BridgeTransfer)`
  - `GetByID(id string)`
  - `GetByLZMessageHash(hash string)`
  - `ListBySender(address string)`
  - `UpdateStatus(id, status string)`
  - `UpdateDestTxHash(id, hash string)`

### Backend - Service

- [x] Create `internal/service/bridge.go`
  - `EstimateGas(sourceChain, destChain, collection, tokenId)` - LayerZero fee estimation
  - `InitiateTransfer(...)` - Create transfer record
  - `GetTransferStatus(id)` - Check LayerZero message status
  - `GetTransfersByUser(address)`
  - LayerZero API client integrated

### Backend - Handler

- [x] Create `internal/handler/bridge.go`
  - `POST /api/v1/bridge/estimate` - Estimate bridge cost
  - `POST /api/v1/bridge/transfer` - Initiate transfer
  - `GET /api/v1/bridge/transfer/:id` - Get transfer status
  - `GET /api/v1/bridge/transfer/:id/status` - Get LayerZero status
  - `GET /api/v1/bridge/transfers/:address` - List user transfers
  - `GET /api/v1/bridge/destinations/:chainId/:collection` - List supported destinations

### Backend - Indexer Updates

- [ ] Add bridge events to Ponder config
  ```typescript
  // ONFTBridge events
  {
    type: "event",
    name: "NFTLocked",
    inputs: [...]
  },
  {
    type: "event",
    name: "NFTUnlocked",
    inputs: [...]
  },
  {
    type: "event",
    name: "OFTSent",
    inputs: [...]
  },
  {
    type: "event",
    name: "OFTReceived",
    inputs: [...]
  }
  ```

- [ ] Create `apps/indexer/src/bridge.ts` event handlers

### Frontend - API & Hooks

- [x] Add bridge API to `lib/api.ts`
  - Bridge types: BridgeTransfer, BridgeFeeEstimate, BridgeDestination, TransferStatus
  - API methods: estimateFee, initiateTransfer, getTransfer, getTransferStatus, getTransfers, getDestinations

- [x] Create `hooks/use-bridge.ts`
  - `useEstimateBridgeFee()` - Query hook for fee estimation
  - `useBridgeNFT()` - Mutation hook for executing bridge transactions
  - `useTransferStatus()` - Query hook with auto-polling
  - `useUserTransfers()` - Query hook for user's transfers
  - `useBridgeApproval()` - Check/set NFT approval for bridge
  - `useBridgeDestinations()` - Query hook for supported destinations

- [x] Add bridge contract ABI and utilities to `lib/contracts.ts`
  - `bridgeAbi` - Bridge contract ABI
  - `getBridgeAddress()` - Get bridge address for chain
  - `getLayerZeroEndpointId()` - Get LZ endpoint ID for chain
  - `buildBridgeParams()` - Build params for contract call

### Frontend - Components

- [x] Create `components/bridge/chain-selector.tsx`
  - Source chain display (ChainBadge component)
  - Destination chain dropdown (ChainSelector component)
  - Visual chain colors and names

- [x] Create `components/bridge/bridge-modal.tsx`
  - Select destination chain
  - Show gas estimate from API
  - Custom receiver address option
  - Confirm bridge transaction
  - Loading states and step progress
  - Success state with transfer tracking link

- [x] Create `components/bridge/transfer-status.tsx`
  - Progress indicator (Initiated -> Sent -> Confirming -> Delivered)
  - Source and destination tx links
  - Status badges
  - TransferHistoryItem component for list view

- [x] Create `components/bridge/index.ts`
  - Re-exports all bridge components

### Frontend - Pages

- [x] Update `collection/[address]/[tokenId]/page.tsx`
  - Add "Bridge" button for owners (both listed and unlisted)
  - Opens bridge modal
  - Feature flag controlled

- [x] Create `app/(marketplace)/bridge/page.tsx`
  - Single transfer detail view with status tracking
  - Bridge transfer history for connected wallet
  - Pending transfers section
  - Completed transfers section
  - How-it-works explanation

- [x] Update navigation
  - Add "Bridge" link to header (feature flag controlled)

### Config Updates

- [x] Update `config/chains.ts`
  - Added `layerZero.endpointId` per chain
  - Added `layerZero.endpoint` address per chain
  - Added `contracts.bridge` and `contracts.bridgeRegistry` per chain
  ```typescript
  layerZero: {
    endpointId: number;
    endpoint: `0x${string}` | null;
  };
  ```

- [x] Update `config/features.ts`
  - Enabled `crossChain` and `bridging` feature flags

---

## LayerZero v2 Chain Endpoint IDs

| Chain | Mainnet EID | Testnet EID |
|-------|-------------|-------------|
| Ethereum | 30101 | 40161 (Sepolia) |
| Base | 30184 | 40245 (Base Sepolia) |
| Arbitrum | 30110 | 40231 |
| Optimism | 30111 | 40232 |
| Polygon | 30109 | 40267 |

---

## Testing Plan

### Unit Tests (Foundry)
- [ ] ONFTBridge lock/unlock
- [ ] WrappedNFT mint/burn permissions
- [ ] BridgeRegistry mappings
- [ ] Gas estimation accuracy

### Integration Tests
- [ ] Local fork testing with LayerZero mock
- [ ] Testnet bridge Sepolia <-> Base Sepolia

### E2E Tests
- [ ] Bridge flow from UI
- [ ] Status tracking updates
- [ ] Error handling (failed transfers)

---

## Technical Decisions

| Decision | Rationale |
|----------|-----------|
| Lock-and-mint (not burn) | Original NFT preserved, can be unlocked later |
| LayerZero v2 | Most mature cross-chain standard, good DX |
| Wrapped tokens | Clear ownership, original stays on source chain |
| Bridge registry | Explicit mapping prevents fake wrapped tokens |

---

## Definition of Done

- [ ] Bridge contracts deployed to Sepolia + Base Sepolia
- [ ] Can bridge NFT from Sepolia to Base Sepolia
- [ ] Can bridge NFT back from Base Sepolia to Sepolia
- [ ] Transfer status visible in UI
- [ ] Gas estimation within 10% of actual
- [ ] All tests passing

---

## Deployment Order

1. Deploy `BridgeRegistry` on all chains
2. Deploy `ONFTBridge` on all chains
3. Configure trusted remotes between bridges
4. Deploy `WrappedNFT` contracts as needed
5. Register wrapped collections in registry

---

## Risk Mitigation

| Risk | Mitigation |
|------|------------|
| LayerZero downtime | Show warning, allow retry |
| Failed messages | Retry mechanism, manual resolution |
| Fake wrapped tokens | Registry-based verification |
| Gas spike | Show real-time estimates before confirm |

---

## Next Phase

Phase 4: Advanced Features - See `PHASE-4-PLAN.md` (create when starting)
