# Riftmarket

**Open-source, white-label, cross-chain NFT marketplace.**

[![CI](https://github.com/riftmarket/riftmarket/actions/workflows/ci.yml/badge.svg)](https://github.com/riftmarket/riftmarket/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

## Features

- **Cross-Chain Trading** — Transfer and trade NFTs across Ethereum, Base, Arbitrum, Optimism, and Polygon using LayerZero
- **Gasless Listings** — EIP-712 signed orders for zero-gas listing creation
- **Seaport Protocol** — Built on OpenSea's battle-tested exchange protocol
- **White-Label Ready** — Fully configurable branding, chains, and features
- **Real-Time Updates** — WebSocket-powered live price feeds and notifications
- **EIP-2981 Royalties** — Automatic creator royalty distribution

## Tech Stack

| Layer | Technology |
|-------|------------|
| **Frontend** | Next.js 15, wagmi v2, viem, RainbowKit, Tailwind CSS, shadcn/ui |
| **Backend** | Go 1.22+, Fiber, gqlgen (GraphQL), sqlc |
| **Database** | PostgreSQL 16 + TimescaleDB, Redis 7 |
| **Contracts** | Solidity 0.8.28, Foundry, Seaport 1.6, LayerZero v2, UUPS Upgradeable |
| **Indexer** | Ponder |

## Quick Start

### Prerequisites

- Node.js 20+
- Go 1.22+
- Docker & Docker Compose
- Foundry
- pnpm 9+

### Setup

```bash
# Clone the repository
git clone https://github.com/riftmarket/riftmarket.git
cd riftmarket

# Install dependencies
make setup

# Copy environment file
copy .env.development .env   # Windows
cp .env.development .env     # Linux/Mac

# Start Docker services (PostgreSQL, Redis)
make docker-up

# Run database migrations
make migrate

# Start local blockchain (optional, new terminal)
make anvil

# Deploy contracts to local blockchain (optional)
make deploy-local

# Start development servers
make dev
```

### Available Commands

```bash
# Development
make help              # Show all commands
make setup             # Install all dependencies
make dev               # Start all development servers
make test              # Run all tests
make build             # Build all packages (dev)
make docker-up         # Start Docker containers (dev)
make docker-down       # Stop Docker containers

# Blockchain
make anvil             # Start local Anvil blockchain
make deploy-local      # Deploy contracts to Anvil

# Database
make migrate           # Run database migrations
make seed              # Seed sample data

# Production
make build-prod        # Build all packages (production optimized)
make docker-up-prod    # Start Docker containers (prod)
make deploy-sepolia    # Deploy to Sepolia testnet
make deploy-mainnet    # Deploy to Ethereum mainnet
```

## Project Structure

```
riftmarket/
├── apps/
│   ├── web/                 # Next.js frontend
│   ├── api/                 # Go backend
│   └── indexer/             # Ponder blockchain indexer
├── packages/
│   └── contracts/           # Solidity smart contracts
├── config/                  # White-label configuration
├── docs/                    # Public documentation (Docusaurus)
├── project-docs/            # Contributor documentation
└── scripts/                 # Build and utility scripts
```

## Configuration

Riftmarket is designed to be white-label. Configure your marketplace in `config/`:

- `site.ts` — Branding, name, links
- `chains.ts` — Supported chains and contract addresses
- `features.ts` — Feature flags
- `api.ts` — API settings

See `project-docs/CUSTOMIZATION.md` for detailed white-labeling guide.

## Documentation

- **Public Docs**: [docs.riftmarket.xyz](https://docs.riftmarket.xyz) — API reference, SDK guides
- **Project Docs**: `project-docs/` — Architecture, contributing guides

## Smart Contracts

All contracts use the **UUPS Proxy Pattern** for upgradeability.

| Contract | Description |
|----------|-------------|
| `Marketplace.sol` | Main exchange contract for order fulfillment |
| `OrderValidator.sol` | EIP-712 signature validation |
| `RoyaltyEngine.sol` | EIP-2981 royalty calculation |
| `ONFTBridge.sol` | LayerZero v2 cross-chain NFT bridge |
| `WrappedNFT.sol` | ERC721 for wrapped tokens on destination chains |
| `BridgeRegistry.sol` | Maps original to wrapped token addresses |

### Local Development

```bash
# Start Anvil (local blockchain)
make anvil

# Deploy to local Anvil
make deploy-local
```

### Deploy to Testnet

```bash
# Deploy marketplace to Sepolia
make deploy-sepolia

# Deploy bridge to multiple testnets (Sepolia + Base Sepolia)
cd packages/contracts
./script/deploy/deploy-testnet.sh      # Linux/Mac
.\script\deploy\deploy-testnet.ps1     # Windows
```

See `packages/contracts/script/deploy/README.md` for detailed deployment instructions.

## Contributing

See `project-docs/contributing/SETUP.md` for development setup and `project-docs/contributing/CODE_STYLE.md` for code standards.

## License

MIT License — see [LICENSE](LICENSE) for details.

---

Built with ❤️ by the Riftmarket team
