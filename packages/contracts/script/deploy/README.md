# Deployment Scripts

Multi-chain deployment scripts for Riftmarket bridge and marketplace contracts.

## Prerequisites

1. **Environment Variables** - Copy `.env.example` to `.env` and fill in:
   ```bash
   DEPLOYER_PRIVATE_KEY=your_private_key_without_0x_prefix

   # Testnet RPCs
   RPC_SEPOLIA=https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY
   RPC_BASE_SEPOLIA=https://base-sepolia.g.alchemy.com/v2/YOUR_KEY

   # Mainnet RPCs
   RPC_ETHEREUM=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY
   RPC_BASE=https://base-mainnet.g.alchemy.com/v2/YOUR_KEY
   RPC_ARBITRUM=https://arb-mainnet.g.alchemy.com/v2/YOUR_KEY
   RPC_OPTIMISM=https://opt-mainnet.g.alchemy.com/v2/YOUR_KEY
   ```

2. **Funded Wallet** - Deployer address needs ETH on each chain for gas

3. **Foundry** - Install from https://getfoundry.sh

## Quick Start

### Testnet Deployment (Sepolia + Base Sepolia)

**Windows (PowerShell):**
```powershell
cd packages/contracts
.\script\deploy\deploy-testnet.ps1
```

**Linux/Mac/Git Bash:**
```bash
cd packages/contracts
chmod +x script/deploy/deploy-testnet.sh
./script/deploy/deploy-testnet.sh
```

### Mainnet Deployment

**Linux/Mac/Git Bash:**
```bash
cd packages/contracts
chmod +x script/deploy/deploy-mainnet.sh

# Deploy to all chains
./script/deploy/deploy-mainnet.sh

# Deploy to specific chains only
./script/deploy/deploy-mainnet.sh ethereum base
```

## Manual Deployment

If you prefer to deploy manually or need more control:

### Step 1: Deploy to Each Chain

```bash
# Sepolia
forge script script/deploy/DeployMultichain.s.sol:DeploySepolia \
  --rpc-url $RPC_SEPOLIA --broadcast --verify

# Base Sepolia
forge script script/deploy/DeployMultichain.s.sol:DeployBaseSepolia \
  --rpc-url $RPC_BASE_SEPOLIA --broadcast --verify

# Arbitrum Sepolia (optional)
forge script script/deploy/DeployMultichain.s.sol:DeployArbitrumSepolia \
  --rpc-url $RPC_ARBITRUM_SEPOLIA --broadcast --verify
```

### Step 2: Configure Peers

After deploying to all chains, configure the bridge peers:

```bash
# Set deployed addresses
export BRIDGE_SEPOLIA=0x...
export BRIDGE_BASE_SEPOLIA=0x...

# Configure peers on Sepolia
forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersTestnet \
  --rpc-url $RPC_SEPOLIA --broadcast

# Configure peers on Base Sepolia
forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersTestnet \
  --rpc-url $RPC_BASE_SEPOLIA --broadcast
```

### Step 3: Add Single Peer (Optional)

To add a new chain to existing deployment:

```bash
export LOCAL_BRIDGE=0x...     # Your bridge on current chain
export REMOTE_BRIDGE=0x...    # Bridge on remote chain
export REMOTE_EID=40231       # LayerZero EID of remote chain

forge script script/deploy/ConfigurePeers.s.sol:ConfigureSinglePeer \
  --rpc-url $RPC_YOUR_CHAIN --broadcast
```

## Deployed Contracts

Each deployment creates:

| Contract | Description |
|----------|-------------|
| `RoyaltyEngine` | EIP-2981 royalty calculation |
| `Marketplace` | Order matching and settlement |
| `BridgeRegistry` | Maps original <-> wrapped NFT addresses |
| `ONFTBridge` | LayerZero ONFT adapter for bridging |

## LayerZero Chain IDs (EIDs)

### Testnet
| Chain | EID |
|-------|-----|
| Sepolia | 40161 |
| Base Sepolia | 40245 |
| Arbitrum Sepolia | 40231 |

### Mainnet
| Chain | EID |
|-------|-----|
| Ethereum | 30101 |
| Base | 30184 |
| Arbitrum | 30110 |
| Optimism | 30111 |

## Verification

Contracts are automatically verified on block explorers with `--verify` flag.

If verification fails, manually verify:

```bash
forge verify-contract <ADDRESS> src/Marketplace.sol:Marketplace \
  --chain-id 11155111 \
  --etherscan-api-key $ETHERSCAN_API_KEY
```

## Troubleshooting

### "NoPeer" Error
Bridges not connected. Run the ConfigurePeers script.

### "NotEnoughNative" Error
LayerZero requires exact fee amount. Frontend should call `estimateFee()` first.

### Deployment Reverted
Check deployer has enough ETH for gas on the target chain.

### Verification Failed
- Set `ETHERSCAN_API_KEY` for Ethereum/Sepolia
- Set `BASESCAN_API_KEY` for Base chains
- Set `ARBISCAN_API_KEY` for Arbitrum
