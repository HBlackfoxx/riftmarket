# PHASE-2-PLAN.md - Core Features

> Completed: January 2026

---

## Overview

**Goal:** Functional single-chain NFT marketplace
**Deliverable:** Users can list, buy, make offers, and view their NFTs
**Duration:** Phase 2

---

## Prerequisites (from Phase 1)

- [x] Monorepo with pnpm workspaces
- [x] PostgreSQL + Redis running via Docker
- [x] Smart contracts deployed to Sepolia
- [x] Go API with Fiber serving GraphQL
- [x] SIWE authentication working
- [x] Ponder indexer for marketplace events

---

## Completed Tasks

### Backend - Database

- [x] Migration `005_verification_status.up.sql`
  - Added `verification_status` column (unverified/pending/verified/blocked)
  - Added `verified_at` timestamp
  - Added `verified_by` admin address
  - Added indexes for filtering

### Backend - Alchemy Integration

- [x] `internal/service/alchemy.go` - Alchemy NFT API service
  - `GetOwnedNFTs()` - Fetch NFTs owned by wallet
  - `GetNFTMetadata()` - Fetch single NFT metadata
  - `GetContractMetadata()` - Fetch collection info
  - Caching with Redis (30s for owned NFTs, 5min for metadata)
  - Chain mapping for all supported networks

- [x] `internal/handler/wallet.go` - Wallet endpoints
  - `GET /api/v1/wallet/:address/nfts` - List owned NFTs
  - `GET /api/v1/wallet/nft/:chainId/:contract/:tokenId` - Get NFT metadata

### Backend - Collection Import

- [x] `internal/service/collection.go` - Import method
  - Fetches metadata from Alchemy
  - Creates collection in database
  - Inherits OpenSea verification status if available
  - Falls back to "Unknown Collection" if Alchemy unavailable

- [x] `internal/handler/collection.go` - Import endpoint
  - `POST /api/v1/collections/import` - Import collection by address

### Backend - Repository Updates

- [x] `internal/repository/collection.go`
  - `GetByAddress()` - Now includes verification fields
  - `List()` - Now includes verification fields
  - `UpdateVerificationStatus()` - Update collection verification
  - `ListByVerificationStatus()` - Filter by status

### Frontend - API & Hooks

- [x] `lib/api.ts`
  - Added `wallet.getOwnedNFTs()`
  - Added `wallet.getNFTMetadata()`
  - Added `collections.import()`

- [x] `hooks/use-wallet-nfts.ts`
  - `useOwnedNFTs()` - Infinite scroll for owned NFTs
  - `useOwnedNFTsList()` - Flat list variant
  - `useNFTMetadata()` - Single NFT lookup

- [x] `hooks/use-collection.ts`
  - Added `useImportCollection()` mutation

### Frontend - Pages

- [x] `app/(marketplace)/my-nfts/page.tsx` - New page
  - Shows all NFTs owned by connected wallet
  - Chain filter dropdown
  - Pagination with "Load More"
  - "List for Sale" button on each NFT
  - Opens CreateListingModal

- [x] `app/(marketplace)/collections/page.tsx` - Updated
  - Added "Import Collection" button
  - Import modal with chain selector and address input
  - Validation and error handling
  - Warning about unverified collections

- [x] `app/(marketplace)/collection/[address]/page.tsx` - Updated
  - Added unverified collection warning banner
  - Yellow warning with "View on Explorer" link

- [x] `app/(marketplace)/collection/[address]/[tokenId]/page.tsx` - Updated
  - Added unverified collection warning banner
  - Uses useCollection hook for verification status

### Frontend - Navigation

- [x] Added "My NFTs" link to all page headers
  - Homepage
  - Collections page
  - Collection detail page
  - NFT detail page

---

## Technical Decisions

| Decision | Rationale |
|----------|-----------|
| Alchemy NFT API | Faster than indexing all transfers ourselves; reliable metadata |
| 30s cache for owned NFTs | Balance between freshness and API rate limits |
| Verification status in DB | Off-chain verification like OpenSea; no on-chain gas costs |
| Import creates minimal record | Works even if Alchemy fails; metadata can be refreshed later |
| Warning banners not modals | Less intrusive; users can still trade at their own risk |

---

## API Endpoints Added

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/wallet/:address/nfts` | List owned NFTs (Alchemy) |
| GET | `/api/v1/wallet/nft/:chainId/:contract/:tokenId` | Get NFT metadata |
| POST | `/api/v1/collections/import` | Import collection by address |

---

## Environment Variables Added

```bash
ALCHEMY_API_KEY=your-alchemy-api-key
```

---

## Files Created/Modified

### Created
- `apps/api/migrations/005_verification_status.up.sql`
- `apps/api/migrations/005_verification_status.down.sql`
- `apps/api/internal/service/alchemy.go`
- `apps/api/internal/handler/wallet.go`
- `apps/web/src/hooks/use-wallet-nfts.ts`
- `apps/web/src/app/(marketplace)/my-nfts/page.tsx`

### Modified
- `apps/api/internal/config/config.go` - Added AlchemyAPIKey
- `apps/api/internal/model/model.go` - Added verification fields
- `apps/api/internal/repository/collection.go` - Verification methods
- `apps/api/internal/service/collection.go` - Import method
- `apps/api/internal/service/service.go` - Wired Alchemy service
- `apps/api/internal/handler/collection.go` - Import endpoint
- `apps/api/internal/handler/handler.go` - Added Wallet handler
- `apps/api/cmd/server/main.go` - Added routes
- `apps/web/src/lib/api.ts` - Wallet & import APIs
- `apps/web/src/hooks/use-collection.ts` - Import hook
- `apps/web/src/hooks/index.ts` - Export wallet hooks
- `apps/web/src/app/page.tsx` - Nav update
- `apps/web/src/app/(marketplace)/collections/page.tsx` - Import UI
- `apps/web/src/app/(marketplace)/collection/[address]/page.tsx` - Warning banner
- `apps/web/src/app/(marketplace)/collection/[address]/[tokenId]/page.tsx` - Warning banner

---

## Definition of Done

- [x] Users can connect wallet
- [x] Users can view their owned NFTs across chains
- [x] Users can import any NFT collection by contract address
- [x] Unverified collections show warning banners
- [x] Users can list owned NFTs for sale
- [x] Users can buy listed NFTs
- [x] Users can make and accept offers
- [x] Real-time updates via WebSocket

---

## Next Phase

Phase 3: Cross-Chain - See `PHASE-3-PLAN.md` (create when starting)

Key features:
- LayerZero v2 ONFT bridge
- Multi-chain indexing
- Cross-chain transfer UI
- Unified token identification
