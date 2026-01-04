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
    bridge: `0x${string}` | null;
    bridgeRegistry: `0x${string}` | null;
  };
  rpcEnvKey: string;
  blockExplorer: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
  // LayerZero v2 configuration
  layerZero: {
    endpointId: number;
    endpoint: `0x${string}` | null;
  };
}

// Seaport 1.6 addresses (same on all chains)
const SEAPORT_ADDRESS = "0x0000000000000068F116a894984e2DB1123eB395" as const;

// LayerZero v2 endpoint addresses
const LZ_ENDPOINT_V2 = "0x1a44076050125825900e736c501f859c50fE728c" as const;
const LZ_ENDPOINT_V2_TESTNET = "0x6EDCE65403992e310A62460808c4b910D972f10f" as const;

export const chainConfigs: Record<number, ChainConfig> = {
  // Mainnet chains
  [mainnet.id]: {
    chain: mainnet,
    enabled: true,
    isTestnet: false,
    contracts: {
      marketplace: null,
      orderValidator: null,
      royaltyEngine: null,
      seaport: SEAPORT_ADDRESS,
      bridge: null,
      bridgeRegistry: null,
    },
    rpcEnvKey: "RPC_ETHEREUM",
    blockExplorer: "https://etherscan.io",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    layerZero: {
      endpointId: 30101,
      endpoint: LZ_ENDPOINT_V2,
    },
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
      bridge: null,
      bridgeRegistry: null,
    },
    rpcEnvKey: "RPC_BASE",
    blockExplorer: "https://basescan.org",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    layerZero: {
      endpointId: 30184,
      endpoint: LZ_ENDPOINT_V2,
    },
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
      bridge: null,
      bridgeRegistry: null,
    },
    rpcEnvKey: "RPC_ARBITRUM",
    blockExplorer: "https://arbiscan.io",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    layerZero: {
      endpointId: 30110,
      endpoint: LZ_ENDPOINT_V2,
    },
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
      bridge: null,
      bridgeRegistry: null,
    },
    rpcEnvKey: "RPC_OPTIMISM",
    blockExplorer: "https://optimistic.etherscan.io",
    nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
    layerZero: {
      endpointId: 30111,
      endpoint: LZ_ENDPOINT_V2,
    },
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
      bridge: null,
      bridgeRegistry: null,
    },
    rpcEnvKey: "RPC_POLYGON",
    blockExplorer: "https://polygonscan.com",
    nativeCurrency: { name: "MATIC", symbol: "MATIC", decimals: 18 },
    layerZero: {
      endpointId: 30109,
      endpoint: LZ_ENDPOINT_V2,
    },
  },

  // Testnet chains
  [sepolia.id]: {
    chain: sepolia,
    enabled: true,
    isTestnet: true,
    contracts: {
      marketplace: null,
      orderValidator: null,
      royaltyEngine: null,
      seaport: SEAPORT_ADDRESS,
      bridge: null,
      bridgeRegistry: null,
    },
    rpcEnvKey: "RPC_SEPOLIA",
    blockExplorer: "https://sepolia.etherscan.io",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    layerZero: {
      endpointId: 40161,
      endpoint: LZ_ENDPOINT_V2_TESTNET,
    },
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
      bridge: null,
      bridgeRegistry: null,
    },
    rpcEnvKey: "RPC_BASE_SEPOLIA",
    blockExplorer: "https://sepolia.basescan.org",
    nativeCurrency: { name: "Sepolia Ether", symbol: "ETH", decimals: 18 },
    layerZero: {
      endpointId: 40245,
      endpoint: LZ_ENDPOINT_V2_TESTNET,
    },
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
