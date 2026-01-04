# =============================================================================
# Riftmarket Makefile
# =============================================================================
# Run `make help` to see available commands

.PHONY: help setup dev build test clean docker-up docker-down migrate seed \
        docker-up-prod docker-down-prod docker-up-blockchain \
        build-prod build-contracts-prod \
        deploy-local deploy-upgrade-local \
        deploy-sepolia-dev deploy-base-sepolia-dev \
        deploy-sepolia deploy-base-sepolia deploy-mainnet deploy-base

# Default target
.DEFAULT_GOAL := help

# =============================================================================
# OS Detection
# =============================================================================
ifeq ($(OS),Windows_NT)
    DETECTED_OS := Windows
    SLEEP := powershell -Command "Start-Sleep -Seconds"
    RM_RF := powershell -Command "Remove-Item -Recurse -Force -ErrorAction SilentlyContinue"
    MKDIR := powershell -Command "New-Item -ItemType Directory -Force"
    FILE_EXISTS = powershell -Command "if (Test-Path $(1)) { exit 0 } else { exit 1 }"
else
    DETECTED_OS := $(shell uname -s)
    SLEEP := sleep
    RM_RF := rm -rf
    MKDIR := mkdir -p
    FILE_EXISTS = test -f $(1)
endif

# =============================================================================
# Help
# =============================================================================
help: ## Show this help message
	@echo "Riftmarket - Cross-Chain NFT Marketplace"
	@echo ""
	@echo "Usage: make [target]"
	@echo ""
	@echo "Targets:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

# =============================================================================
# Setup
# =============================================================================
setup: ## Install all dependencies
	@echo "Installing pnpm dependencies..."
	pnpm install
	@echo "Installing Go dependencies..."
	cd apps/api && go mod tidy
	@echo "Installing Foundry dependencies..."
	cd packages/contracts && forge install
	@echo "Setup complete!"

setup-env: ## Create .env from .env.example
ifeq ($(OS),Windows_NT)
	@powershell -Command "if (-not (Test-Path .env)) { Copy-Item .env.example .env; Write-Host '.env file created. Please update with your values.' } else { Write-Host '.env file already exists.' }"
else
	@test -f .env && echo ".env file already exists." || (cp .env.example .env && echo ".env file created. Please update with your values.")
endif

# =============================================================================
# Development
# =============================================================================
dev: docker-up ## Start all development services
	@echo "Starting development servers..."
	pnpm exec concurrently --kill-others --names "api,web,idx" --prefix-colors "blue,magenta,cyan" \
		"cd apps/api && go run cmd/server/main.go" \
		"pnpm --filter @riftmarket/web dev" \
		"pnpm --filter @riftmarket/indexer dev"

dev-api: ## Start Go API server
	cd apps/api && go run cmd/server/main.go

dev-web: ## Start Next.js frontend
	pnpm --filter @riftmarket/web dev

dev-indexer: ## Start Ponder indexer
	pnpm --filter @riftmarket/indexer dev

# =============================================================================
# Docker - Development
# =============================================================================
docker-up: ## Start Docker containers for development
	docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d postgres redis
	@echo "Waiting for services to be healthy..."
	@$(SLEEP) 3
	@docker compose ps

docker-up-blockchain: ## Start Docker with Anvil blockchain
	docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile blockchain up -d
	@echo "Waiting for services to be healthy..."
	@$(SLEEP) 3
	@docker compose ps

docker-down: ## Stop Docker containers
	docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile blockchain down

docker-logs: ## View Docker container logs
	docker compose logs -f

docker-clean: ## Remove Docker volumes (WARNING: deletes data)
	docker compose -f docker-compose.yml -f docker-compose.dev.yml down -v
	@echo "Docker volumes removed."

# =============================================================================
# Docker - Production
# =============================================================================
docker-up-prod: ## Start Docker containers for production
	docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d
	@docker compose ps

docker-down-prod: ## Stop production Docker containers
	docker compose -f docker-compose.yml -f docker-compose.prod.yml down

# =============================================================================
# Blockchain (Local Development)
# =============================================================================
anvil: ## Start local Anvil node
	anvil --chain-id 31337

anvil-docker: ## Start Anvil in Docker
	docker compose -f docker-compose.yml -f docker-compose.dev.yml --profile blockchain up -d anvil
	@echo "Anvil running at http://localhost:8545"

deploy-local: ## Deploy contracts to local Anvil
	cd packages/contracts && forge script script/Deploy.s.sol:DeployLocal --rpc-url http://localhost:8545 --broadcast
	@echo "Contracts deployed to Anvil!"

deploy-upgrade-local: ## Upgrade contracts on local Anvil
	cd packages/contracts && forge script script/Deploy.s.sol:Upgrade --rpc-url http://localhost:8545 --broadcast

# =============================================================================
# Database
# =============================================================================
migrate: ## Run database migrations
	cd apps/api && go run cmd/migrate/main.go up

migrate-down: ## Rollback last migration
	cd apps/api && go run cmd/migrate/main.go down

migrate-create: ## Create new migration (usage: make migrate-create name=create_users)
	cd apps/api && go run cmd/migrate/main.go create $(name)

seed: ## Seed database with sample data
	cd apps/api && go run cmd/seed/main.go

db-reset: ## Reset database (migrate down, up, seed)
	@make migrate-down
	@make migrate
	@make seed

# =============================================================================
# Build - Development
# =============================================================================
build: ## Build all packages (development)
	@echo "Building contracts..."
	cd packages/contracts && forge build
	@echo "Building API..."
	cd apps/api && go build -o bin/server cmd/server/main.go
	@echo "Building web..."
	pnpm --filter @riftmarket/web build
	@echo "Build complete!"

build-contracts: ## Build smart contracts (development)
	cd packages/contracts && forge build

build-api: ## Build Go API
	cd apps/api && go build -o bin/server cmd/server/main.go

build-web: ## Build Next.js frontend
	pnpm --filter @riftmarket/web build

# =============================================================================
# Build - Production
# =============================================================================
build-prod: ## Build all packages (production optimized)
	@echo "Building contracts (production)..."
	cd packages/contracts && forge build --profile production
	@echo "Building API (production)..."
	cd apps/api && CGO_ENABLED=0 go build -ldflags="-s -w" -o bin/server cmd/server/main.go
	@echo "Building web (production)..."
	NODE_ENV=production pnpm --filter @riftmarket/web build
	@echo "Production build complete!"

build-contracts-prod: ## Build smart contracts (production optimized)
	cd packages/contracts && forge build --profile production

# =============================================================================
# Testing
# =============================================================================
test: ## Run all tests
	@make test-contracts
	@make test-api
	@make test-web

test-contracts: ## Run Foundry contract tests
	cd packages/contracts && forge test -vvv

test-contracts-coverage: ## Run contract tests with coverage
	cd packages/contracts && forge coverage

test-contracts-gas: ## Run contract tests with gas report
	cd packages/contracts && forge test --gas-report

test-api: ## Run Go API tests
	cd apps/api && go test ./...

test-api-coverage: ## Run API tests with coverage
	cd apps/api && go test -coverprofile=coverage.out ./...
	cd apps/api && go tool cover -html=coverage.out -o coverage.html

test-web: ## Run frontend tests
	pnpm --filter @riftmarket/web test

# =============================================================================
# Linting & Formatting
# =============================================================================
lint: ## Run all linters
	@make lint-contracts
	@make lint-api
	@make lint-web

lint-contracts: ## Lint Solidity contracts
	cd packages/contracts && solhint 'src/**/*.sol'

lint-api: ## Lint Go code
	cd apps/api && golangci-lint run

lint-web: ## Lint frontend code
	pnpm --filter @riftmarket/web lint

format: ## Format all code
	cd packages/contracts && forge fmt
	cd apps/api && gofmt -w .
	pnpm format

# =============================================================================
# Smart Contracts - Testnet (Development)
# =============================================================================
# Usage: RPC_SEPOLIA=https://... DEPLOYER_PRIVATE_KEY=0x... FEE_RECIPIENT=0x... make deploy-sepolia-dev
deploy-sepolia-dev: ## Deploy contracts to Sepolia (dev build, no verify)
	cd packages/contracts && forge script script/Deploy.s.sol:Deploy --rpc-url $${RPC_SEPOLIA} --broadcast

deploy-base-sepolia-dev: ## Deploy contracts to Base Sepolia (dev build, no verify)
	cd packages/contracts && forge script script/Deploy.s.sol:Deploy --rpc-url $${RPC_BASE_SEPOLIA} --broadcast

# =============================================================================
# Smart Contracts - Testnet (Production Build)
# =============================================================================
# Usage: RPC_SEPOLIA=https://... DEPLOYER_PRIVATE_KEY=0x... FEE_RECIPIENT=0x... ETHERSCAN_API_KEY=... make deploy-sepolia
deploy-sepolia: ## Deploy contracts to Sepolia (production build + verify)
	cd packages/contracts && forge script script/Deploy.s.sol:Deploy --profile production --rpc-url $${RPC_SEPOLIA} --broadcast --verify --etherscan-api-key $${ETHERSCAN_API_KEY}

deploy-base-sepolia: ## Deploy contracts to Base Sepolia (production build + verify)
	cd packages/contracts && forge script script/Deploy.s.sol:Deploy --profile production --rpc-url $${RPC_BASE_SEPOLIA} --broadcast --verify --etherscan-api-key $${BASESCAN_API_KEY}

# =============================================================================
# Smart Contracts - Production (Mainnet)
# =============================================================================
# Usage: RPC_ETHEREUM=https://... DEPLOYER_PRIVATE_KEY=0x... FEE_RECIPIENT=0x... ETHERSCAN_API_KEY=... make deploy-mainnet
deploy-mainnet: ## Deploy contracts to Ethereum mainnet (PRODUCTION)
	@echo "WARNING: Deploying to MAINNET. This will cost real ETH."
	@echo "Press Ctrl+C within 5 seconds to cancel..."
	@$(SLEEP) 5
	cd packages/contracts && forge script script/Deploy.s.sol:Deploy --profile production --rpc-url $${RPC_ETHEREUM} --broadcast --verify --etherscan-api-key $${ETHERSCAN_API_KEY}

deploy-base: ## Deploy contracts to Base mainnet (PRODUCTION)
	@echo "WARNING: Deploying to Base MAINNET. This will cost real ETH."
	@echo "Press Ctrl+C within 5 seconds to cancel..."
	@$(SLEEP) 5
	cd packages/contracts && forge script script/Deploy.s.sol:Deploy --profile production --rpc-url $${RPC_BASE} --broadcast --verify --etherscan-api-key $${BASESCAN_API_KEY}

# =============================================================================
# Documentation
# =============================================================================
docs-dev: ## Start documentation site locally
	cd docs && pnpm dev

docs-build: ## Build documentation site
	cd docs && pnpm build

# =============================================================================
# Utilities
# =============================================================================
clean: ## Clean build artifacts
	cd packages/contracts && forge clean
	$(RM_RF) apps/api/bin
	pnpm --filter @riftmarket/web clean
	@echo "Clean complete!"

typecheck: ## Run TypeScript type checking
	pnpm typecheck

generate: ## Generate code (GraphQL, sqlc, etc.)
	cd apps/api && go generate ./...
	pnpm --filter @riftmarket/indexer codegen
