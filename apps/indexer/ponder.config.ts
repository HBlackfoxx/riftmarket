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

// Environment-based configuration
const isProduction = process.env.NODE_ENV === "production";

// Network configurations
const networks: Record<string, { chainId: number; transport: ReturnType<typeof http> }> = {};
const contractNetworks: Record<string, { address: `0x${string}`; startBlock: number }> = {};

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

export default createConfig({
  networks,
  contracts: {
    Marketplace: {
      network: contractNetworks,
      abi: MarketplaceABI,
    },
  },
});
