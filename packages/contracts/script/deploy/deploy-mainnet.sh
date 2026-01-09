#!/bin/bash
# =============================================================================
# Deploy Bridge Contracts to Mainnet (Ethereum + Base + Arbitrum + Optimism)
# =============================================================================
#
# WARNING: This script deploys to MAINNET. Double-check all settings!
#
# Prerequisites:
#   - DEPLOYER_PRIVATE_KEY set in .env
#   - RPC URLs set: RPC_ETHEREUM, RPC_BASE, RPC_ARBITRUM, RPC_OPTIMISM
#   - Funded deployer wallet on all chains
#   - Etherscan/Basescan API keys for verification
#
# Usage:
#   cd packages/contracts
#   ./script/deploy/deploy-mainnet.sh [chains]
#
# Examples:
#   ./script/deploy/deploy-mainnet.sh                    # Deploy to all chains
#   ./script/deploy/deploy-mainnet.sh ethereum base      # Deploy to ETH + Base only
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

# Default to all chains if none specified
CHAINS="${@:-ethereum base arbitrum optimism}"

echo -e "${RED}========================================${NC}"
echo -e "${RED}  WARNING: MAINNET DEPLOYMENT${NC}"
echo -e "${RED}========================================${NC}"
echo ""
echo -e "Deploying to: ${YELLOW}$CHAINS${NC}"
echo ""
read -p "Are you sure you want to deploy to MAINNET? (yes/no): " CONFIRM
if [ "$CONFIRM" != "yes" ]; then
    echo "Deployment cancelled."
    exit 0
fi

# Load environment variables
if [ -f "$CONTRACTS_DIR/../../.env" ]; then
    source "$CONTRACTS_DIR/../../.env"
    echo -e "${GREEN}Loaded .env from project root${NC}"
elif [ -f "$CONTRACTS_DIR/.env" ]; then
    source "$CONTRACTS_DIR/.env"
    echo -e "${GREEN}Loaded .env from contracts directory${NC}"
else
    echo -e "${RED}Error: No .env file found${NC}"
    exit 1
fi

# Validate required environment variables
if [ -z "$DEPLOYER_PRIVATE_KEY" ]; then
    echo -e "${RED}Error: DEPLOYER_PRIVATE_KEY not set${NC}"
    exit 1
fi

cd "$CONTRACTS_DIR"

# Storage for deployed addresses
declare -A BRIDGES
declare -A REGISTRIES
declare -A MARKETPLACES
declare -A ROYALTY_ENGINES

# =============================================================================
# Deploy to each chain
# =============================================================================

for CHAIN in $CHAINS; do
    echo ""
    echo -e "${YELLOW}Deploying to $CHAIN...${NC}"
    echo "=========================================="

    case $CHAIN in
        ethereum)
            RPC_URL="$RPC_ETHEREUM"
            SCRIPT="DeployEthereum"
            ;;
        base)
            RPC_URL="$RPC_BASE"
            SCRIPT="DeployBase"
            ;;
        arbitrum)
            RPC_URL="$RPC_ARBITRUM"
            SCRIPT="DeployArbitrum"
            ;;
        optimism)
            RPC_URL="$RPC_OPTIMISM"
            SCRIPT="DeployOptimism"
            ;;
        *)
            echo -e "${RED}Unknown chain: $CHAIN${NC}"
            continue
            ;;
    esac

    if [ -z "$RPC_URL" ]; then
        echo -e "${RED}Error: RPC URL not set for $CHAIN${NC}"
        exit 1
    fi

    OUTPUT=$(forge script "script/deploy/DeployMultichain.s.sol:$SCRIPT" \
        --rpc-url "$RPC_URL" \
        --broadcast \
        --verify \
        --slow 2>&1 | tee /dev/tty)

    # Extract addresses
    BRIDGE=$(echo "$OUTPUT" | grep -oP 'ONFTBridge:\s*\K0x[a-fA-F0-9]{40}' | head -1)
    REGISTRY=$(echo "$OUTPUT" | grep -oP 'BridgeRegistry:\s*\K0x[a-fA-F0-9]{40}' | head -1)
    MARKETPLACE=$(echo "$OUTPUT" | grep -oP 'Marketplace:\s*\K0x[a-fA-F0-9]{40}' | head -1)
    ROYALTY_ENGINE=$(echo "$OUTPUT" | grep -oP 'RoyaltyEngine:\s*\K0x[a-fA-F0-9]{40}' | head -1)

    if [ -z "$BRIDGE" ]; then
        echo -e "${RED}Failed to extract bridge address for $CHAIN${NC}"
        exit 1
    fi

    BRIDGES[$CHAIN]=$BRIDGE
    REGISTRIES[$CHAIN]=$REGISTRY
    MARKETPLACES[$CHAIN]=$MARKETPLACE
    ROYALTY_ENGINES[$CHAIN]=$ROYALTY_ENGINE

    echo -e "${GREEN}$CHAIN deployment complete!${NC}"
    echo "  Bridge: $BRIDGE"
    echo "  Registry: $REGISTRY"
done

# =============================================================================
# Configure Peers
# =============================================================================
echo ""
echo -e "${YELLOW}Configuring peers between all chains...${NC}"
echo "=========================================="

# Export bridge addresses for the peer configuration script
export BRIDGE_ETHEREUM="${BRIDGES[ethereum]:-}"
export BRIDGE_BASE="${BRIDGES[base]:-}"
export BRIDGE_ARBITRUM="${BRIDGES[arbitrum]:-}"
export BRIDGE_OPTIMISM="${BRIDGES[optimism]:-}"

for CHAIN in $CHAINS; do
    echo ""
    echo -e "${CYAN}Configuring peers on $CHAIN...${NC}"

    case $CHAIN in
        ethereum) RPC_URL="$RPC_ETHEREUM" ;;
        base) RPC_URL="$RPC_BASE" ;;
        arbitrum) RPC_URL="$RPC_ARBITRUM" ;;
        optimism) RPC_URL="$RPC_OPTIMISM" ;;
    esac

    forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersMainnet \
        --rpc-url "$RPC_URL" \
        --broadcast

    echo -e "${GREEN}$CHAIN peers configured!${NC}"
done

# =============================================================================
# Summary
# =============================================================================
echo ""
echo -e "${CYAN}========================================${NC}"
echo -e "${CYAN}  MAINNET Deployment Complete!${NC}"
echo -e "${CYAN}========================================${NC}"
echo ""
echo "Add these to your .env file:"
echo ""

for CHAIN in $CHAINS; do
    UPPER_CHAIN=$(echo "$CHAIN" | tr '[:lower:]' '[:upper:]')
    echo "# $CHAIN Mainnet"
    echo "MARKETPLACE_$UPPER_CHAIN=${MARKETPLACES[$CHAIN]}"
    echo "ROYALTY_ENGINE_$UPPER_CHAIN=${ROYALTY_ENGINES[$CHAIN]}"
    echo "BRIDGE_$UPPER_CHAIN=${BRIDGES[$CHAIN]}"
    echo "BRIDGE_REGISTRY_$UPPER_CHAIN=${REGISTRIES[$CHAIN]}"
    echo ""
done

echo -e "${GREEN}All bridges are connected and ready for cross-chain transfers!${NC}"
echo ""
echo -e "${YELLOW}IMPORTANT: Update your frontend config with these addresses!${NC}"
