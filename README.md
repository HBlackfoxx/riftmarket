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
| **Contracts** | Solidity 0.8.24, Foundry, Seaport 1.6, LayerZero v2 |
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

# Start Docker services (PostgreSQL, Redis)
make docker-up

# Run database migrations
make migrate

# Start development servers
make dev
```

### Available Commands

```bash
make help           # Show all commands
make setup          # Install all dependencies
make dev            # Start all development servers
make test           # Run all tests
make build          # Build all packages
make docker-up      # Start Docker containers
make docker-down    # Stop Docker containers
make migrate        # Run database migrations
make lint           # Run all linters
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

| Contract | Description |
|----------|-------------|
| `Marketplace.sol` | Main exchange contract for order fulfillment |
| `OrderValidator.sol` | EIP-712 signature validation |
| `RoyaltyEngine.sol` | EIP-2981 royalty calculation |

### Deploy to Testnet

```bash
# Deploy to Sepolia
cd packages/contracts
forge script script/Deploy.s.sol --rpc-url $RPC_SEPOLIA --broadcast --verify
```

## Contributing

See `project-docs/contributing/SETUP.md` for development setup and `project-docs/contributing/CODE_STYLE.md` for code standards.

## License

MIT License — see [LICENSE](LICENSE) for details.

---

Built with ❤️ by the Riftmarket team
