/**
 * Chain Configuration
 *
 * Defines supported chains and their contract addresses.
 * Forkers can modify this to support different chains.
 */

import {
  mainnet,
  base,
  arbitrum,
  optimism,
  polygon,
  sepolia,
  baseSepolia,
} from "viem/chains";
import type { Chain } from "viem";

export interface ChainConfig {
  chain: Chain;
  enabled: boolean;
  isTestnet: boolean;
  contracts: {
    marketplace: `0x${string}` | null;
    orderValidator: `0x${string}` | null;
    royaltyEngine: `0x${string}` | null;
    seaport: `0x${string}`;
  };
  rpcEnvKey: string;
  blockExplorer: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

// Seaport 1.6 addresses (same on all chains)
const SEAPORT_ADDRESS = "0x0000000000000068F116a894984e2DB1123eB395" as const;

export const chainConfigs: Record<number, ChainConfig> = {
  // Mainnet chains
  [mainnet.id]: {
    chain: mainnet,
    enabled: true,
    isTestnet: false,
    contracts: {
      marketplace: null, // Deployed in Phase 1
      orderValidator: null,
      royaltyEngine: null,
      seaport: SEAPORT_ADDRESS,
    },
    rpcEnvKey: "RPC_ETHEREUM",
    blockExplorer: "https://etherscan.io",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  },
  [base.id]: {
    chain: base,
    enabled: true,
    isTestnet: false,
    contracts: {
      marketplace: null,
      orderValidator: null,
      royaltyEngine: null,
      seaport: SEAPORT_ADDRESS,
    },
    rpcEnvKey: "RPC_BASE",
    blockExplorer: "https://basescan.org",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  },
  [arbitrum.id]: {
    chain: arbitrum,
    enabled: true,
    isTestnet: false,
    contracts: {
      marketplace: null,
      orderValidator: null,
      royaltyEngine: null,
      seaport: SEAPORT_ADDRESS,
    },
    rpcEnvKey: "RPC_ARBITRUM",
    blockExplorer: "https://arbiscan.io",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  },
  [optimism.id]: {
    chain: optimism,
    enabled: true,
    isTestnet: false,
    contracts: {
      marketplace: null,
      orderValidator: null,
      royaltyEngine: null,
      seaport: SEAPORT_ADDRESS,
    },
    rpcEnvKey: "RPC_OPTIMISM",
    blockExplorer: "https://optimistic.etherscan.io",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  },
  [polygon.id]: {
    chain: polygon,
    enabled: true,
    isTestnet: false,
    contracts: {
      marketplace: null,
      orderValidator: null,
      royaltyEngine: null,
      seaport: SEAPORT_ADDRESS,
    },
    rpcEnvKey: "RPC_POLYGON",
    blockExplorer: "https://polygonscan.com",
    nativeCurrency: { name: "MATIC", symbol: "MATIC", decimals: 18 },
  },

  // Testnet chains
  [sepolia.id]: {
    chain: sepolia,
    enabled: true,
    isTestnet: true,
    contracts: {
      marketplace: null, // Will be populated after deployment
      orderValidator: null,
      royaltyEngine: null,
      seaport: SEAPORT_ADDRESS,
    },
    rpcEnvKey: "RPC_SEPOLIA",
    blockExplorer: "https://sepolia.etherscan.io",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
  },
  [baseSepolia.id]: {
    chain: baseSepolia,
    enabled: true,
    isTestnet: true,
    contracts: {
      marketplace: null,
      orderValidator: null,
      royaltyEngine: null,
      seaport: SEAPORT_ADDRESS,
    },
    rpcEnvKey: "RPC_BASE_SEPOLIA",
    blockExplorer: "https://sepolia.basescan.org",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
  },
};

/**
 * Get chain config by chain ID
 */
export function getChainConfig(chainId: number): ChainConfig | undefined {
  return chainConfigs[chainId];
}

/**
 * Get all enabled chains
 */
export function getEnabledChains(includeTestnets = false): ChainConfig[] {
  return Object.values(chainConfigs).filter(
    (config) => config.enabled && (includeTestnets || !config.isTestnet)
  );
}

/**
 * Get all enabled chain objects for wagmi
 */
export function getChains(includeTestnets = false): Chain[] {
  return getEnabledChains(includeTestnets).map((config) => config.chain);
}
