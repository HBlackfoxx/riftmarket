import { createConfig } from "@ponder/core";
import { http } from "viem";

// ABI for Marketplace contract events
const MarketplaceABI = [
  {
    type: "event",
    name: "OrderFulfilled",
    inputs: [
      { indexed: true, name: "orderHash", type: "bytes32" },
      { indexed: true, name: "maker", type: "address" },
      { indexed: true, name: "taker", type: "address" },
      { indexed: false, name: "collection", type: "address" },
      { indexed: false, name: "tokenId", type: "uint256" },
      { indexed: false, name: "amount", type: "uint256" },
      { indexed: false, name: "price", type: "uint256" },
      { indexed: false, name: "paymentToken", type: "address" },
    ],
  },
  {
    type: "event",
    name: "OrderCancelled",
    inputs: [
      { indexed: true, name: "orderHash", type: "bytes32" },
      { indexed: true, name: "maker", type: "address" },
    ],
  },
  {
    type: "event",
    name: "RoyaltyPaid",
    inputs: [
      { indexed: true, name: "collection", type: "address" },
      { indexed: true, name: "tokenId", type: "uint256" },
      { indexed: true, name: "receiver", type: "address" },
      { indexed: false, name: "amount", type: "uint256" },
    ],
  },
] as const;

// ABI for ONFTBridge contract events
const BridgeABI = [
  {
    type: "event",
    name: "NFTLocked",
    inputs: [
      { indexed: true, name: "guid", type: "bytes32" },
      { indexed: true, name: "collection", type: "address" },
      { indexed: true, name: "tokenId", type: "uint256" },
      { indexed: false, name: "sender", type: "address" },
      { indexed: false, name: "dstEid", type: "uint32" },
      { indexed: false, name: "receiver", type: "address" },
    ],
  },
  {
    type: "event",
    name: "NFTReceived",
    inputs: [
      { indexed: true, name: "guid", type: "bytes32" },
      { indexed: true, name: "wrappedCollection", type: "address" },
      { indexed: true, name: "tokenId", type: "uint256" },
      { indexed: false, name: "receiver", type: "address" },
      { indexed: false, name: "srcEid", type: "uint32" },
    ],
  },
  {
    type: "event",
    name: "NFTBurned",
    inputs: [
      { indexed: true, name: "guid", type: "bytes32" },
      { indexed: true, name: "wrappedCollection", type: "address" },
      { indexed: true, name: "tokenId", type: "uint256" },
      { indexed: false, name: "sender", type: "address" },
      { indexed: false, name: "dstEid", type: "uint32" },
    ],
  },
  {
    type: "event",
    name: "NFTUnlocked",
    inputs: [
      { indexed: true, name: "guid", type: "bytes32" },
      { indexed: true, name: "collection", type: "address" },
      { indexed: true, name: "tokenId", type: "uint256" },
      { indexed: false, name: "receiver", type: "address" },
    ],
  },
] as const;

// Environment-based configuration
const isProduction = process.env.NODE_ENV === "production";

// Network configurations
const networks: Record<string, { chainId: number; transport: ReturnType<typeof http> }> = {};
const contractNetworks: Record<string, { address: `0x${string}`; startBlock: number }> = {};
const bridgeNetworks: Record<string, { address: `0x${string}`; startBlock: number }> = {};

// Local Anvil (development only)
if (!isProduction && process.env.RPC_LOCAL) {
  networks.anvil = {
    chainId: 31337,
    transport: http(process.env.RPC_LOCAL),
  };
  if (process.env.MARKETPLACE_LOCAL) {
    contractNetworks.anvil = {
      address: process.env.MARKETPLACE_LOCAL as `0x${string}`,
      startBlock: 0,
    };
  }
  if (process.env.BRIDGE_LOCAL) {
    bridgeNetworks.anvil = {
      address: process.env.BRIDGE_LOCAL as `0x${string}`,
      startBlock: 0,
    };
  }
}

// Sepolia testnet
if (process.env.RPC_SEPOLIA && process.env.MARKETPLACE_SEPOLIA) {
  networks.sepolia = {
    chainId: 11155111,
    transport: http(process.env.RPC_SEPOLIA),
  };
  contractNetworks.sepolia = {
    address: process.env.MARKETPLACE_SEPOLIA as `0x${string}`,
    startBlock: Number(process.env.MARKETPLACE_SEPOLIA_START_BLOCK || 0),
  };
  if (process.env.BRIDGE_SEPOLIA) {
    bridgeNetworks.sepolia = {
      address: process.env.BRIDGE_SEPOLIA as `0x${string}`,
      startBlock: Number(process.env.BRIDGE_SEPOLIA_START_BLOCK || 0),
    };
  }
}

// Ethereum mainnet (production)
if (process.env.RPC_ETHEREUM && process.env.MARKETPLACE_ETHEREUM) {
  networks.ethereum = {
    chainId: 1,
    transport: http(process.env.RPC_ETHEREUM),
  };
  contractNetworks.ethereum = {
    address: process.env.MARKETPLACE_ETHEREUM as `0x${string}`,
    startBlock: Number(process.env.MARKETPLACE_ETHEREUM_START_BLOCK || 0),
  };
  if (process.env.BRIDGE_ETHEREUM) {
    bridgeNetworks.ethereum = {
      address: process.env.BRIDGE_ETHEREUM as `0x${string}`,
      startBlock: Number(process.env.BRIDGE_ETHEREUM_START_BLOCK || 0),
    };
  }
}

// Base mainnet (production)
if (process.env.RPC_BASE && process.env.MARKETPLACE_BASE) {
  networks.base = {
    chainId: 8453,
    transport: http(process.env.RPC_BASE),
  };
  contractNetworks.base = {
    address: process.env.MARKETPLACE_BASE as `0x${string}`,
    startBlock: Number(process.env.MARKETPLACE_BASE_START_BLOCK || 0),
  };
  if (process.env.BRIDGE_BASE) {
    bridgeNetworks.base = {
      address: process.env.BRIDGE_BASE as `0x${string}`,
      startBlock: Number(process.env.BRIDGE_BASE_START_BLOCK || 0),
    };
  }
}

// Fallback for local development if no env vars set
if (Object.keys(networks).length === 0) {
  networks.anvil = {
    chainId: 31337,
    transport: http("http://localhost:8545"),
  };
  contractNetworks.anvil = {
    address: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9", // Default local deployment
    startBlock: 0,
  };
}

// Build config with conditionally included contracts
const contracts: Record<string, { network: Record<string, { address: `0x${string}`; startBlock: number }>; abi: readonly unknown[] }> = {
  Marketplace: {
    network: contractNetworks,
    abi: MarketplaceABI,
  },
};

// Only add Bridge contract if at least one network has it configured
if (Object.keys(bridgeNetworks).length > 0) {
  contracts.Bridge = {
    network: bridgeNetworks,
    abi: BridgeABI,
  };
}

export default createConfig({
  networks,
  contracts,
});
