/**
 * Contract ABIs and Utilities
 *
 * Contains Marketplace ABI, EIP-712 types, and contract interaction utilities.
 */

import { getChainConfig } from "@/../../config/chains";

// ============================================================================
// Order Types
// ============================================================================

export enum OrderType {
  LISTING = 0,
  OFFER = 1,
}

export enum TokenStandard {
  ERC721 = 0,
  ERC1155 = 1,
}

export interface Order {
  maker: `0x${string}`;
  taker: `0x${string}`;
  collection: `0x${string}`;
  tokenId: bigint;
  amount: bigint;
  paymentToken: `0x${string}`;
  price: bigint;
  startTime: bigint;
  endTime: bigint;
  salt: bigint;
  orderType: OrderType;
  tokenStandard: TokenStandard;
}

export interface OrderStatus {
  isValidated: boolean;
  isCancelled: boolean;
  filledAmount: bigint;
}

// ============================================================================
// Zero Addresses
// ============================================================================

export const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000" as const;

// Native ETH is represented as zero address
export const NATIVE_TOKEN = ZERO_ADDRESS;

// ============================================================================
// Marketplace ABI
// ============================================================================

export const marketplaceAbi = [
  {
    type: "function",
    name: "fulfillOrder",
    inputs: [
      {
        name: "order",
        type: "tuple",
        components: [
          { name: "maker", type: "address" },
          { name: "taker", type: "address" },
          { name: "collection", type: "address" },
          { name: "tokenId", type: "uint256" },
          { name: "amount", type: "uint256" },
          { name: "paymentToken", type: "address" },
          { name: "price", type: "uint256" },
          { name: "startTime", type: "uint256" },
          { name: "endTime", type: "uint256" },
          { name: "salt", type: "uint256" },
          { name: "orderType", type: "uint8" },
          { name: "tokenStandard", type: "uint8" },
        ],
      },
      { name: "signature", type: "bytes" },
    ],
    outputs: [],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "cancelOrder",
    inputs: [
      {
        name: "order",
        type: "tuple",
        components: [
          { name: "maker", type: "address" },
          { name: "taker", type: "address" },
          { name: "collection", type: "address" },
          { name: "tokenId", type: "uint256" },
          { name: "amount", type: "uint256" },
          { name: "paymentToken", type: "address" },
          { name: "price", type: "uint256" },
          { name: "startTime", type: "uint256" },
          { name: "endTime", type: "uint256" },
          { name: "salt", type: "uint256" },
          { name: "orderType", type: "uint8" },
          { name: "tokenStandard", type: "uint8" },
        ],
      },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "getOrderHash",
    inputs: [
      {
        name: "order",
        type: "tuple",
        components: [
          { name: "maker", type: "address" },
          { name: "taker", type: "address" },
          { name: "collection", type: "address" },
          { name: "tokenId", type: "uint256" },
          { name: "amount", type: "uint256" },
          { name: "paymentToken", type: "address" },
          { name: "price", type: "uint256" },
          { name: "startTime", type: "uint256" },
          { name: "endTime", type: "uint256" },
          { name: "salt", type: "uint256" },
          { name: "orderType", type: "uint8" },
          { name: "tokenStandard", type: "uint8" },
        ],
      },
    ],
    outputs: [{ name: "", type: "bytes32" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "validateOrder",
    inputs: [
      {
        name: "order",
        type: "tuple",
        components: [
          { name: "maker", type: "address" },
          { name: "taker", type: "address" },
          { name: "collection", type: "address" },
          { name: "tokenId", type: "uint256" },
          { name: "amount", type: "uint256" },
          { name: "paymentToken", type: "address" },
          { name: "price", type: "uint256" },
          { name: "startTime", type: "uint256" },
          { name: "endTime", type: "uint256" },
          { name: "salt", type: "uint256" },
          { name: "orderType", type: "uint8" },
          { name: "tokenStandard", type: "uint8" },
        ],
      },
      { name: "signature", type: "bytes" },
    ],
    outputs: [{ name: "isValid", type: "bool" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getOrderStatus",
    inputs: [{ name: "orderHash", type: "bytes32" }],
    outputs: [
      {
        name: "status",
        type: "tuple",
        components: [
          { name: "isValidated", type: "bool" },
          { name: "isCancelled", type: "bool" },
          { name: "filledAmount", type: "uint256" },
        ],
      },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getNonce",
    inputs: [{ name: "maker", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "incrementNonce",
    inputs: [],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "event",
    name: "OrderFulfilled",
    inputs: [
      { name: "orderHash", type: "bytes32", indexed: true },
      { name: "maker", type: "address", indexed: true },
      { name: "taker", type: "address", indexed: true },
      { name: "collection", type: "address", indexed: false },
      { name: "tokenId", type: "uint256", indexed: false },
      { name: "amount", type: "uint256", indexed: false },
      { name: "price", type: "uint256", indexed: false },
      { name: "paymentToken", type: "address", indexed: false },
    ],
  },
  {
    type: "event",
    name: "OrderCancelled",
    inputs: [
      { name: "orderHash", type: "bytes32", indexed: true },
      { name: "maker", type: "address", indexed: true },
    ],
  },
] as const;

// ============================================================================
// ERC721 ABI (for approvals)
// ============================================================================

export const erc721Abi = [
  {
    type: "function",
    name: "approve",
    inputs: [
      { name: "to", type: "address" },
      { name: "tokenId", type: "uint256" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "setApprovalForAll",
    inputs: [
      { name: "operator", type: "address" },
      { name: "approved", type: "bool" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "isApprovedForAll",
    inputs: [
      { name: "owner", type: "address" },
      { name: "operator", type: "address" },
    ],
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getApproved",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "ownerOf",
    inputs: [{ name: "tokenId", type: "uint256" }],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },
] as const;

// ============================================================================
// ERC20 ABI (for payment tokens)
// ============================================================================

export const erc20Abi = [
  {
    type: "function",
    name: "approve",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
    stateMutability: "nonpayable",
  },
  {
    type: "function",
    name: "allowance",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "balanceOf",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "uint256" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "decimals",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "symbol",
    inputs: [],
    outputs: [{ name: "", type: "string" }],
    stateMutability: "view",
  },
] as const;

// ============================================================================
// EIP-712 Domain and Types
// ============================================================================

export function getEIP712Domain(chainId: number, marketplaceAddress: `0x${string}`) {
  return {
    name: "Riftmarket",
    version: "1",
    chainId,
    verifyingContract: marketplaceAddress,
  } as const;
}

export const orderTypes = {
  Order: [
    { name: "maker", type: "address" },
    { name: "taker", type: "address" },
    { name: "collection", type: "address" },
    { name: "tokenId", type: "uint256" },
    { name: "amount", type: "uint256" },
    { name: "paymentToken", type: "address" },
    { name: "price", type: "uint256" },
    { name: "startTime", type: "uint256" },
    { name: "endTime", type: "uint256" },
    { name: "salt", type: "uint256" },
    { name: "orderType", type: "uint8" },
    { name: "tokenStandard", type: "uint8" },
  ],
} as const;

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Get marketplace address for a chain
 */
export function getMarketplaceAddress(chainId: number): `0x${string}` | null {
  const config = getChainConfig(chainId);
  return config?.contracts.marketplace ?? null;
}

/**
 * Generate a random salt for order uniqueness
 */
export function generateSalt(): bigint {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return BigInt("0x" + Array.from(bytes).map(b => b.toString(16).padStart(2, "0")).join(""));
}

/**
 * Convert order to tuple format for contract calls
 */
export function orderToTuple(order: Order): readonly [
  `0x${string}`,
  `0x${string}`,
  `0x${string}`,
  bigint,
  bigint,
  `0x${string}`,
  bigint,
  bigint,
  bigint,
  bigint,
  number,
  number
] {
  return [
    order.maker,
    order.taker,
    order.collection,
    order.tokenId,
    order.amount,
    order.paymentToken,
    order.price,
    order.startTime,
    order.endTime,
    order.salt,
    order.orderType,
    order.tokenStandard,
  ] as const;
}

/**
 * Check if payment token is native ETH
 */
export function isNativeToken(paymentToken: `0x${string}`): boolean {
  return paymentToken.toLowerCase() === NATIVE_TOKEN.toLowerCase();
}

/**
 * Build a listing order
 */
export function buildListingOrder(params: {
  maker: `0x${string}`;
  collection: `0x${string}`;
  tokenId: bigint;
  price: bigint;
  paymentToken?: `0x${string}`;
  startTime?: bigint;
  endTime?: bigint;
  taker?: `0x${string}`;
  tokenStandard?: TokenStandard;
}): Order {
  const now = BigInt(Math.floor(Date.now() / 1000));
  const oneWeek = BigInt(7 * 24 * 60 * 60);

  return {
    maker: params.maker,
    taker: params.taker ?? ZERO_ADDRESS,
    collection: params.collection,
    tokenId: params.tokenId,
    amount: BigInt(1),
    paymentToken: params.paymentToken ?? NATIVE_TOKEN,
    price: params.price,
    startTime: params.startTime ?? now,
    endTime: params.endTime ?? now + oneWeek,
    salt: generateSalt(),
    orderType: OrderType.LISTING,
    tokenStandard: params.tokenStandard ?? TokenStandard.ERC721,
  };
}

/**
 * Build an offer order
 */
export function buildOfferOrder(params: {
  maker: `0x${string}`;
  collection: `0x${string}`;
  tokenId: bigint;
  price: bigint;
  paymentToken: `0x${string}`;
  startTime?: bigint;
  endTime?: bigint;
  tokenStandard?: TokenStandard;
}): Order {
  const now = BigInt(Math.floor(Date.now() / 1000));
  const oneWeek = BigInt(7 * 24 * 60 * 60);

  return {
    maker: params.maker,
    taker: ZERO_ADDRESS,
    collection: params.collection,
    tokenId: params.tokenId,
    amount: BigInt(1),
    paymentToken: params.paymentToken,
    price: params.price,
    startTime: params.startTime ?? now,
    endTime: params.endTime ?? now + oneWeek,
    salt: generateSalt(),
    orderType: OrderType.OFFER,
    tokenStandard: params.tokenStandard ?? TokenStandard.ERC721,
  };
}

// ============================================================================
// Bridge Contract ABI
// ============================================================================

export const bridgeAbi = [
  {
    type: "function",
    name: "bridge",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "dstEid", type: "uint32" },
          { name: "collection", type: "address" },
          { name: "tokenId", type: "uint256" },
          { name: "receiver", type: "address" },
          { name: "minGas", type: "uint128" },
          { name: "extraOptions", type: "bytes" },
        ],
      },
    ],
    outputs: [{ name: "guid", type: "bytes32" }],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "bridgeBack",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "dstEid", type: "uint32" },
          { name: "collection", type: "address" },
          { name: "tokenId", type: "uint256" },
          { name: "receiver", type: "address" },
          { name: "minGas", type: "uint128" },
          { name: "extraOptions", type: "bytes" },
        ],
      },
    ],
    outputs: [{ name: "guid", type: "bytes32" }],
    stateMutability: "payable",
  },
  {
    type: "function",
    name: "quoteBridge",
    inputs: [
      {
        name: "params",
        type: "tuple",
        components: [
          { name: "dstEid", type: "uint32" },
          { name: "collection", type: "address" },
          { name: "tokenId", type: "uint256" },
          { name: "receiver", type: "address" },
          { name: "minGas", type: "uint128" },
          { name: "extraOptions", type: "bytes" },
        ],
      },
    ],
    outputs: [
      { name: "nativeFee", type: "uint256" },
      { name: "lzTokenFee", type: "uint256" },
    ],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "lockedTokens",
    inputs: [
      { name: "collection", type: "address" },
      { name: "tokenId", type: "uint256" },
    ],
    outputs: [
      { name: "originalOwner", type: "address" },
      { name: "dstEid", type: "uint32" },
      { name: "lockedAt", type: "uint64" },
    ],
    stateMutability: "view",
  },
  {
    type: "event",
    name: "NFTLocked",
    inputs: [
      { name: "collection", type: "address", indexed: true },
      { name: "tokenId", type: "uint256", indexed: true },
      { name: "owner", type: "address", indexed: true },
      { name: "dstEid", type: "uint32", indexed: false },
      { name: "receiver", type: "address", indexed: false },
      { name: "guid", type: "bytes32", indexed: false },
    ],
  },
  {
    type: "event",
    name: "NFTUnlocked",
    inputs: [
      { name: "collection", type: "address", indexed: true },
      { name: "tokenId", type: "uint256", indexed: true },
      { name: "owner", type: "address", indexed: true },
      { name: "srcEid", type: "uint32", indexed: false },
    ],
  },
] as const;

// ============================================================================
// Bridge Utility Functions
// ============================================================================

/**
 * Get bridge address for a chain
 */
export function getBridgeAddress(chainId: number): `0x${string}` | null {
  const config = getChainConfig(chainId);
  return config?.contracts.bridge ?? null;
}

/**
 * Get LayerZero endpoint ID for a chain
 */
export function getLayerZeroEndpointId(chainId: number): number | null {
  const config = getChainConfig(chainId);
  return config?.layerZero.endpointId ?? null;
}

/**
 * Build bridge params for contract call
 */
export function buildBridgeParams(params: {
  destChainId: number;
  collection: `0x${string}`;
  tokenId: bigint;
  receiver: `0x${string}`;
  minGas?: bigint;
  extraOptions?: `0x${string}`;
}): {
  dstEid: number;
  collection: `0x${string}`;
  tokenId: bigint;
  receiver: `0x${string}`;
  minGas: bigint;
  extraOptions: `0x${string}`;
} | null {
  const dstEid = getLayerZeroEndpointId(params.destChainId);
  if (!dstEid) return null;

  return {
    dstEid,
    collection: params.collection,
    tokenId: params.tokenId,
    receiver: params.receiver,
    minGas: params.minGas ?? BigInt(200000), // Default gas for receiving
    extraOptions: params.extraOptions ?? "0x",
  };
}
