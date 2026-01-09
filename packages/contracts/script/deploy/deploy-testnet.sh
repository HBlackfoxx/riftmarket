#!/bin/bash
# =============================================================================
# Deploy Bridge Contracts to Testnet (Sepolia + Base Sepolia)
# =============================================================================
#
# Prerequisites:
#   - DEPLOYER_PRIVATE_KEY set in .env
#   - RPC_SEPOLIA and RPC_BASE_SEPOLIA set in .env
#   - Funded deployer wallet on both chains
#
# Usage:
#   cd packages/contracts
#   ./script/deploy/deploy-testnet.sh
#
# =============================================================================

set -e  # Exit on error

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
CONTRACTS_DIR="$(cd "$SCRIPT_DIR/../.." && pwd)"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  Riftmarket Bridge - Testnet Deploy${NC}"
echo -e "${CYAN}========================================${NC}"

# Load environment variables
if [ -f "$CONTRACTS_DIR/../../.env" ]; then
    source "$CONTRACTS_DIR/../../.env"
    echo -e "${GREEN}Loaded .env from project root${NC}"
elif [ -f "$CONTRACTS_DIR/.env" ]; then
    source "$CONTRACTS_DIR/.env"
    echo -e "${GREEN}Loaded .env from contracts directory${NC}"
else
    echo -e "${RED}Error: No .env file found${NC}"
    echo "Please create .env with DEPLOYER_PRIVATE_KEY, RPC_SEPOLIA, RPC_BASE_SEPOLIA"
    exit 1
fi

# Validate required environment variables
if [ -z "$DEPLOYER_PRIVATE_KEY" ]; then
    echo -e "${RED}Error: DEPLOYER_PRIVATE_KEY not set${NC}"
    exit 1
fi

if [ -z "$RPC_SEPOLIA" ]; then
    echo -e "${RED}Error: RPC_SEPOLIA not set${NC}"
    exit 1
fi

if [ -z "$RPC_BASE_SEPOLIA" ]; then
    echo -e "${RED}Error: RPC_BASE_SEPOLIA not set${NC}"
    exit 1
fi

cd "$CONTRACTS_DIR"

# =============================================================================
# Step 1: Deploy to Sepolia
# =============================================================================
echo ""
echo -e "${YELLOW}Step 1: Deploying to Sepolia...${NC}"
echo "=========================================="

SEPOLIA_OUTPUT=$(forge script script/deploy/DeployMultichain.s.sol:DeploySepolia \
    --rpc-url "$RPC_SEPOLIA" \
    --broadcast \
    --verify 2>&1 | tee /dev/tty)

# Extract contract addresses from output
BRIDGE_SEPOLIA=$(echo "$SEPOLIA_OUTPUT" | grep -oP 'ONFTBridge:\s*\K0x[a-fA-F0-9]{40}' | head -1)
REGISTRY_SEPOLIA=$(echo "$SEPOLIA_OUTPUT" | grep -oP 'BridgeRegistry:\s*\K0x[a-fA-F0-9]{40}' | head -1)
MARKETPLACE_SEPOLIA=$(echo "$SEPOLIA_OUTPUT" | grep -oP 'Marketplace:\s*\K0x[a-fA-F0-9]{40}' | head -1)
ROYALTY_ENGINE_SEPOLIA=$(echo "$SEPOLIA_OUTPUT" | grep -oP 'RoyaltyEngine:\s*\K0x[a-fA-F0-9]{40}' | head -1)

if [ -z "$BRIDGE_SEPOLIA" ]; then
    echo -e "${RED}Failed to extract Sepolia bridge address${NC}"
    exit 1
fi

echo -e "${GREEN}Sepolia deployment complete!${NC}"
echo "  Bridge: $BRIDGE_SEPOLIA"
echo "  Registry: $REGISTRY_SEPOLIA"

# =============================================================================
# Step 2: Deploy to Base Sepolia
# =============================================================================
echo ""
echo -e "${YELLOW}Step 2: Deploying to Base Sepolia...${NC}"
echo "=========================================="

BASE_SEPOLIA_OUTPUT=$(forge script script/deploy/DeployMultichain.s.sol:DeployBaseSepolia \
    --rpc-url "$RPC_BASE_SEPOLIA" \
    --broadcast \
    --verify 2>&1 | tee /dev/tty)

# Extract contract addresses
BRIDGE_BASE_SEPOLIA=$(echo "$BASE_SEPOLIA_OUTPUT" | grep -oP 'ONFTBridge:\s*\K0x[a-fA-F0-9]{40}' | head -1)
REGISTRY_BASE_SEPOLIA=$(echo "$BASE_SEPOLIA_OUTPUT" | grep -oP 'BridgeRegistry:\s*\K0x[a-fA-F0-9]{40}' | head -1)
MARKETPLACE_BASE_SEPOLIA=$(echo "$BASE_SEPOLIA_OUTPUT" | grep -oP 'Marketplace:\s*\K0x[a-fA-F0-9]{40}' | head -1)
ROYALTY_ENGINE_BASE_SEPOLIA=$(echo "$BASE_SEPOLIA_OUTPUT" | grep -oP 'RoyaltyEngine:\s*\K0x[a-fA-F0-9]{40}' | head -1)

if [ -z "$BRIDGE_BASE_SEPOLIA" ]; then
    echo -e "${RED}Failed to extract Base Sepolia bridge address${NC}"
    exit 1
fi

echo -e "${GREEN}Base Sepolia deployment complete!${NC}"
echo "  Bridge: $BRIDGE_BASE_SEPOLIA"
echo "  Registry: $REGISTRY_BASE_SEPOLIA"

# =============================================================================
# Step 3: Configure Peers on Sepolia
# =============================================================================
echo ""
echo -e "${YELLOW}Step 3: Configuring peers on Sepolia...${NC}"
echo "=========================================="

BRIDGE_SEPOLIA=$BRIDGE_SEPOLIA \
BRIDGE_BASE_SEPOLIA=$BRIDGE_BASE_SEPOLIA \
forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersTestnet \
    --rpc-url "$RPC_SEPOLIA" \
    --broadcast

echo -e "${GREEN}Sepolia peers configured!${NC}"

# =============================================================================
# Step 4: Configure Peers on Base Sepolia
# =============================================================================
echo ""
echo -e "${YELLOW}Step 4: Configuring peers on Base Sepolia...${NC}"
echo "=========================================="

BRIDGE_SEPOLIA=$BRIDGE_SEPOLIA \
BRIDGE_BASE_SEPOLIA=$BRIDGE_BASE_SEPOLIA \
forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersTestnet \
    --rpc-url "$RPC_BASE_SEPOLIA" \
    --broadcast

echo -e "${GREEN}Base Sepolia peers configured!${NC}"

# =============================================================================
# Summary
# =============================================================================
echo ""
echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  Deployment Complete!${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""
echo "Add these to your .env file:"
echo ""
echo "# Sepolia Testnet"
echo "MARKETPLACE_SEPOLIA=$MARKETPLACE_SEPOLIA"
echo "ROYALTY_ENGINE_SEPOLIA=$ROYALTY_ENGINE_SEPOLIA"
echo "BRIDGE_SEPOLIA=$BRIDGE_SEPOLIA"
echo "BRIDGE_REGISTRY_SEPOLIA=$REGISTRY_SEPOLIA"
echo ""
echo "# Base Sepolia Testnet"
echo "MARKETPLACE_BASE_SEPOLIA=$MARKETPLACE_BASE_SEPOLIA"
echo "ROYALTY_ENGINE_BASE_SEPOLIA=$ROYALTY_ENGINE_BASE_SEPOLIA"
echo "BRIDGE_BASE_SEPOLIA=$BRIDGE_BASE_SEPOLIA"
echo "BRIDGE_REGISTRY_BASE_SEPOLIA=$REGISTRY_BASE_SEPOLIA"
echo ""
echo -e "${GREEN}Bridges are now connected and ready for cross-chain transfers!${NC}"
