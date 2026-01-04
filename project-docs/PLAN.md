# PLAN.md - Development Roadmap

> High-level phases. Create detailed plan when starting each phase.

---

## Planning Approach

```
PLAN.md (this file)
├── High-level phases & goals
├── What to build (not how)
└── Updated as project evolves

PHASE-X-PLAN.md (create when starting phase)
├── Detailed tasks with checkboxes
├── Technical decisions
├── Day-by-day or week-by-week breakdown
└── Specific implementation details
```

**Rule:** Create `PHASE-X-PLAN.md` only when starting that phase. Don't plan too far ahead.

---

## How to Create a Phase Plan

When starting a new phase, follow these steps:

### Step 1: Analyze Previous Work

Before creating `PHASE-X-PLAN.md`, review:

```
1. Read completed phase plans (PHASE-1-PLAN.md, PHASE-2-PLAN.md, etc.)
2. Review actual code written:
   - apps/web/        → Frontend structure, components, patterns used
   - apps/api/        → Backend structure, endpoints, services
   - apps/indexer/    → Indexer setup, events tracked
   - packages/contracts/ → Contracts deployed, ABIs
3. Check database schema → Current tables, migrations
4. Review what worked/didn't work in previous phases
5. Check Tech Decisions Log below for context
```

### Step 2: Understand Dependencies

Map what the new phase needs from previous phases:

```
Phase 2 needs from Phase 1:
├── Working GraphQL API
├── Database schema
├── Deployed contracts
└── Auth system (SIWE)

Phase 3 needs from Phase 2:
├── Working indexer
├── Listing/buying flow
├── Frontend components
└── WebSocket setup
```

### Step 3: Create the Phase Plan

```bash
# Create new phase plan
touch project-docs/PHASE-X-PLAN.md
```

Include these sections:
- **Overview** — Goal, deliverable, duration
- **Prerequisites** — What must exist from previous phases
- **Tasks** — Detailed checkboxes grouped by area
- **Technical Decisions** — Decisions to make during this phase
- **Blockers & Issues** — Track problems
- **Definition of Done** — Checklist for completion

### Step 4: Reference Existing Code

When writing tasks, reference actual file paths:

```markdown
### Frontend Tasks

- [ ] Add chain selector to `apps/web/components/web3/chain-selector.tsx`
- [ ] Update `apps/web/lib/wagmi.ts` with new chain configs
- [ ] Modify `apps/web/hooks/use-listings.ts` for multi-chain
```

### Example: Creating Phase 3 Plan

```markdown
## Before Creating PHASE-3-PLAN.md

1. Review PHASE-2-PLAN.md completion status
2. Check apps/web/ for:
   - Which components exist?
   - How is state managed?
   - What hooks are available?
3. Check apps/api/ for:
   - Current GraphQL schema
   - Existing services
   - How listings work
4. Check packages/contracts/ for:
   - Deployed contract addresses
   - Current ABI structure
5. Then create PHASE-3-PLAN.md with specific tasks
   that build on this existing code
```

---

## Current Status

| Phase | Status | Deliverable |
|-------|--------|-------------|
| **Phase 1:** Foundation | ✅ Complete | Backend + Contracts on testnet |
| **Phase 2:** Core Features | ✅ Complete | Single-chain marketplace |
| **Phase 3:** Cross-Chain | ⬜ Waiting | Multi-chain transfers |
| **Phase 4:** Advanced | ⬜ Waiting | Auctions, analytics, profiles, admin |
| **Phase 5:** Production | ⬜ Waiting | Open-source release |

**Current Phase:** 3 — Cross-Chain (ready to start)
**Last Updated:** January 2026

---

## Phase 1: Foundation

**Goal:** Infrastructure and core building blocks

**Deliverable:** Backend serving GraphQL, contracts deployed to testnet

### What to Build

- [ ] Monorepo setup (pnpm workspaces)
- [ ] Docker Compose (PostgreSQL, Redis)
- [ ] CI/CD with GitHub Actions
- [ ] Smart contracts (Marketplace, OrderValidator, RoyaltyEngine)
- [ ] Foundry tests (90%+ coverage)
- [ ] Deploy to Sepolia testnet
- [ ] PostgreSQL schema + migrations
- [ ] TimescaleDB for price history
- [ ] Go backend with Fiber
- [ ] GraphQL API (gqlgen)
- [ ] SIWE authentication
- [ ] Basic health endpoints

### When Complete

- [ ] `make dev` starts all services
- [ ] GraphQL playground accessible
- [ ] Contracts verified on testnet
- [ ] All tests passing in CI

**→ When done, create `PHASE-2-PLAN.md`**

---

## Phase 2: Core Features

**Goal:** Functional single-chain marketplace

**Deliverable:** Users can list, buy, and make offers on testnet

### What to Build

**Indexing & Data:**
- [x] Indexer (Ponder) for marketplace events
- [x] NFT ownership tracking (via Alchemy NFT API)
- [x] Collection import (add any collection)
- [x] Verification status for collections (unverified/verified/blocked)

**Trading:**
- [x] Listing creation with EIP-712 signatures
- [x] Order fulfillment (buy flow)
- [x] Offer/bid system
- [x] Royalty calculation (EIP-2981)

**Backend:**
- [x] Collection stats aggregation
- [x] WebSocket real-time updates

**Frontend:**
- [x] Next.js frontend with App Router
- [x] wagmi + RainbowKit integration
- [x] Collection browser
- [x] NFT detail page
- [x] Listing/buying flow UI
- [x] "My NFTs" page (user's owned NFTs)
- [x] Warning banners on unverified collections

### When Complete

- [x] Can connect wallet
- [x] Can see owned NFTs
- [x] Can browse collections (with verification badges)
- [x] Can list NFT for sale
- [x] Can buy listed NFT
- [x] Can make/accept offers
- [x] Real-time price updates

**→ When done, create `PHASE-3-PLAN.md`**

---

## Phase 3: Cross-Chain

**Goal:** NFT transfers between chains

**Deliverable:** Working cross-chain transfers on 2+ chains

### What to Build

- [ ] ONFTBridge.sol (LayerZero v2)
- [ ] Lock-and-mint mechanism
- [ ] Cross-chain gas estimation
- [ ] Multi-chain indexing
- [ ] Unified token identification
- [ ] Transfer status tracking
- [ ] Chain selector UI
- [ ] Cross-chain transfer flow
- [ ] Multi-chain portfolio view

### Supported Chains

| Chain | Chain ID | Priority |
|-------|----------|----------|
| Ethereum | 1 | P0 |
| Base | 8453 | P0 |
| Arbitrum | 42161 | P1 |
| Optimism | 10 | P1 |
| Polygon | 137 | P2 |

### When Complete

- [ ] Can transfer NFT from Ethereum to Base
- [ ] Transfer status visible in UI
- [ ] Gas estimation accurate
- [ ] Indexer tracks both chains

**→ When done, create `PHASE-4-PLAN.md`**

---

## Phase 4: Advanced Features

**Goal:** Feature-complete marketplace

**Deliverable:** Auctions, analytics, user profiles, admin tools

### What to Build

**Trading Features:**
- [ ] Dutch auctions
- [ ] English auctions
- [ ] Collection offers (offer on any NFT in collection)
- [ ] Trait-based offers
- [ ] Bulk listing (list multiple NFTs at once)
- [ ] Cart / sweep functionality
- [ ] Bundle sales (sell multiple NFTs together)
- [ ] Counter offers

**Analytics & Discovery:**
- [ ] Price history charts
- [ ] Volume analytics
- [ ] Rarity rankings
- [ ] Trending collections
- [ ] Category/tag system for collections
- [ ] Advanced search with filters

**User Features:**
- [ ] User profiles (customizable)
- [ ] Favorites / watchlist
- [ ] Activity feed (personal)
- [ ] Hidden items (hide NFTs from profile)
- [ ] Notification system (sales, offers, outbid)
- [ ] Email notifications (optional)

**Admin App (`apps/admin/`)** — Separate from main web app:
- [ ] Admin dashboard (Next.js app)
- [ ] Admin authentication (role-based, separate from user SIWE)
- [ ] Verification request queue
- [ ] Verification review workflow (approve/reject)
- [ ] Report management (users report scams)
- [ ] Takedown system (remove reported items)
- [ ] Collection blocklist management
- [ ] Platform statistics & metrics

**Public Web (`apps/web/`)** — User-facing features:
- [ ] Verification request form (collection owners apply)
- [ ] Report collection/item button

### When Complete

- [ ] All auction types working
- [ ] Analytics dashboard live
- [ ] User profiles editable
- [ ] Activity feed real-time
- [ ] Admin app deployed separately
- [ ] Admin can verify/block collections
- [ ] Users can request verification via web app

**→ When done, create `PHASE-5-PLAN.md`**

---

## Phase 5: Production Ready

**Goal:** Launch-ready open-source release

**Deliverable:** Audited, documented, production-ready

### What to Build

- [ ] Smart contract audit (external)
- [ ] Backend security review
- [ ] Load testing (k6)
- [ ] Query optimization
- [ ] CDN configuration
- [ ] Complete API docs (Docusaurus)
- [ ] SDK documentation
- [ ] Deployment guides
- [ ] Video tutorials
- [ ] Clean codebase
- [ ] CONTRIBUTING.md
- [ ] Issue templates
- [ ] README.md
- [ ] Bug bounty (optional)

### When Complete

- [ ] Audit report clean
- [ ] Load test passes 10x traffic
- [ ] Docs site live
- [ ] GitHub repo public
- [ ] First external contributor

---

## Priority Matrix

| Priority | Features |
|----------|----------|
| **P0** | Wallet, Listings, Buying, Indexer, Basic UI |
| **P1** | Offers, Real-time, Cross-chain, Collection stats |
| **P2** | Auctions, Analytics, Profiles, Bulk operations |
| **P3** | Notifications, Creator tools, Admin panel |

---

## Tech Decisions Log

| Date | Decision | Rationale |
|------|----------|-----------|
| Jan 2026 | Go backend | Better concurrency, faster than Node |
| Jan 2026 | Seaport exchange | Battle-tested, gas efficient |
| Jan 2026 | LayerZero cross-chain | Most mature ONFT standard |
| Jan 2026 | Ponder indexer | Faster DX than The Graph |
| Jan 2026 | Cyan/teal theme | Professional, not overused like purple |

---

## Notes

- **Don't plan too far ahead** — Requirements change
- **Create phase plan when starting** — More accurate
- **Update this file** — As you learn and pivot
- **Track decisions** — In the log above
