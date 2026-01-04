# =============================================================================
# Riftmarket Makefile
# =============================================================================
# Run `make help` to see available commands

.PHONY: help setup dev build test clean docker-up docker-down migrate seed

# Default target
.DEFAULT_GOAL := help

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
	cd apps/api && go mod download
	@echo "Installing Foundry dependencies..."
	cd packages/contracts && forge install
	@echo "Setup complete!"

setup-env: ## Create .env from .env.example
	@if [ ! -f .env ]; then \
		cp .env.example .env; \
		echo ".env file created. Please update with your values."; \
	else \
		echo ".env file already exists."; \
	fi

# =============================================================================
# Development
# =============================================================================
dev: docker-up ## Start all development services
	@echo "Starting development servers..."
	@make -j3 dev-api dev-web dev-indexer

dev-api: ## Start Go API server
	cd apps/api && go run cmd/server/main.go

dev-web: ## Start Next.js frontend
	pnpm --filter @riftmarket/web dev

dev-indexer: ## Start Ponder indexer
	pnpm --filter @riftmarket/indexer dev

# =============================================================================
# Docker
# =============================================================================
docker-up: ## Start Docker containers (PostgreSQL, Redis)
	docker compose up -d postgres redis
	@echo "Waiting for services to be healthy..."
	@sleep 3
	@docker compose ps

docker-down: ## Stop Docker containers
	docker compose down

docker-logs: ## View Docker container logs
	docker compose logs -f

docker-clean: ## Remove Docker volumes (WARNING: deletes data)
	docker compose down -v
	@echo "Docker volumes removed."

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
# Build
# =============================================================================
build: ## Build all packages
	@echo "Building contracts..."
	cd packages/contracts && forge build
	@echo "Building API..."
	cd apps/api && go build -o bin/server cmd/server/main.go
	@echo "Building web..."
	pnpm --filter @riftmarket/web build
	@echo "Build complete!"

build-contracts: ## Build smart contracts
	cd packages/contracts && forge build

build-api: ## Build Go API
	cd apps/api && go build -o bin/server cmd/server/main.go

build-web: ## Build Next.js frontend
	pnpm --filter @riftmarket/web build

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
# Smart Contracts
# =============================================================================
deploy-sepolia: ## Deploy contracts to Sepolia testnet
	cd packages/contracts && forge script script/Deploy.s.sol --rpc-url $(RPC_SEPOLIA) --broadcast --verify

deploy-local: ## Deploy contracts to local Anvil
	cd packages/contracts && forge script script/Deploy.s.sol --rpc-url http://localhost:8545 --broadcast

anvil: ## Start local Anvil node
	anvil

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
	cd apps/api && rm -rf bin/
	pnpm --filter @riftmarket/web clean
	@echo "Clean complete!"

typecheck: ## Run TypeScript type checking
	pnpm typecheck

generate: ## Generate code (GraphQL, sqlc, etc.)
	cd apps/api && go generate ./...
	pnpm --filter @riftmarket/indexer codegen
