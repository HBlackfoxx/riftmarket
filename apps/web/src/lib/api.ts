/**
 * API Client
 *
 * Fetch wrapper for interacting with the Riftmarket API.
 */

import { apiConfig } from "@/../../config/api";

interface FetchOptions extends RequestInit {
  params?: Record<string, string | number | undefined>;
}

class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Build URL with query parameters
 */
function buildUrl(path: string, params?: Record<string, string | number | undefined>): string {
  const url = new URL(`${apiConfig.baseUrl}${apiConfig.restPrefix}${path}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) {
        url.searchParams.append(key, String(value));
      }
    });
  }
  return url.toString();
}

/**
 * Get auth token from storage
 */
function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("auth_token");
}

/**
 * Base fetch function with error handling
 */
async function apiFetch<T>(path: string, options: FetchOptions = {}): Promise<T> {
  const { params, ...fetchOptions } = options;
  const url = buildUrl(path, params);

  const headers: HeadersInit = {
    "Content-Type": "application/json",
    ...fetchOptions.headers,
  };

  const token = getAuthToken();
  if (token) {
    (headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(url, {
    ...fetchOptions,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      response.status,
      errorData.error || "unknown_error",
      errorData.message || "An unknown error occurred"
    );
  }

  return response.json();
}

// ============================================================================
// Listings API
// ============================================================================

export interface Listing {
  id: string;
  chainId: number;
  collectionAddress: string;
  tokenId: string;
  makerAddress: string;
  takerAddress: string | null;
  paymentToken: string;
  price: string;
  salt: string;
  startTime: string;
  endTime: string;
  orderHash: string;
  signature: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateListingParams {
  chainId: number;
  collectionAddress: string;
  tokenId: string;
  takerAddress?: string;
  paymentToken: string;
  price: string;
  salt: string;
  startTime: number;
  endTime: number;
  orderHash: string;
  signature: string;
}

export const listings = {
  get: (id: string) => apiFetch<Listing>(`/listings/${id}`),

  getByToken: (chainId: number, collection: string, tokenId: string) =>
    apiFetch<Listing>(`/listings/token/${chainId}/${collection}/${tokenId}`),

  listByCollection: (
    chainId: number,
    collection: string,
    params?: { limit?: number; offset?: number }
  ) =>
    apiFetch<{ listings: Listing[]; limit: number; offset: number }>(
      `/listings/collection/${chainId}/${collection}`,
      { params }
    ),

  create: (data: CreateListingParams) =>
    apiFetch<Listing>("/listings/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  cancel: (id: string) =>
    apiFetch<{ status: string }>(`/listings/${id}`, {
      method: "DELETE",
    }),
};

// ============================================================================
// Offers API
// ============================================================================

export interface Offer {
  id: string;
  chainId: number;
  collectionAddress: string;
  tokenId: string | null;
  makerAddress: string;
  paymentToken: string;
  price: string;
  salt: string;
  startTime: string;
  endTime: string;
  orderHash: string;
  signature: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOfferParams {
  chainId: number;
  collectionAddress: string;
  tokenId?: string;
  paymentToken: string;
  price: string;
  salt: string;
  startTime: number;
  endTime: number;
  orderHash: string;
  signature: string;
}

export const offers = {
  get: (id: string) => apiFetch<Offer>(`/offers/${id}`),

  listByToken: (
    chainId: number,
    collection: string,
    tokenId: string,
    params?: { limit?: number; offset?: number }
  ) =>
    apiFetch<{ offers: Offer[]; limit: number; offset: number }>(
      `/offers/token/${chainId}/${collection}/${tokenId}`,
      { params }
    ),

  listByCollection: (
    chainId: number,
    collection: string,
    params?: { limit?: number; offset?: number }
  ) =>
    apiFetch<{ offers: Offer[]; limit: number; offset: number }>(
      `/offers/collection/${chainId}/${collection}`,
      { params }
    ),

  listByMaker: (address: string, params?: { limit?: number; offset?: number }) =>
    apiFetch<{ offers: Offer[]; limit: number; offset: number }>(
      `/offers/maker/${address}`,
      { params }
    ),

  getHighest: (chainId: number, collection: string, tokenId: string) =>
    apiFetch<Offer>(`/offers/highest/${chainId}/${collection}/${tokenId}`),

  create: (data: CreateOfferParams) =>
    apiFetch<Offer>("/offers/", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  cancel: (id: string) =>
    apiFetch<{ status: string }>(`/offers/${id}`, {
      method: "DELETE",
    }),
};

// ============================================================================
// Auth API
// ============================================================================

export interface AuthSession {
  sessionId: string;
  address: string;
  expiresAt: string;
}

export const auth = {
  getNonce: (address: string) =>
    apiFetch<{ nonce: string }>("/auth/nonce", { params: { address } }),

  verify: (message: string, signature: string) =>
    apiFetch<AuthSession>("/auth/verify", {
      method: "POST",
      body: JSON.stringify({ message, signature }),
    }),

  logout: () =>
    apiFetch<{ status: string }>("/auth/logout", {
      method: "POST",
    }),
};

// ============================================================================
// Tokens API
// ============================================================================

export interface Token {
  id: string;
  chainId: number;
  collectionAddress: string;
  tokenId: string;
  ownerAddress: string;
  name: string | null;
  description: string | null;
  imageUrl: string | null;
  animationUrl: string | null;
  metadataUri: string | null;
  rarityRank: number | null;
  rarityScore: number | null;
  createdAt: string;
  updatedAt: string;
}

export const tokens = {
  get: (chainId: number, collection: string, tokenId: string) =>
    apiFetch<Token>(`/tokens/${chainId}/${collection}/${tokenId}`),

  listByCollection: (
    chainId: number,
    collection: string,
    params?: { limit?: number; offset?: number }
  ) =>
    apiFetch<{ tokens: Token[]; limit: number; offset: number }>(
      `/tokens/collection/${chainId}/${collection}`,
      { params }
    ),

  listByOwner: (address: string, params?: { limit?: number; offset?: number }) =>
    apiFetch<{ tokens: Token[]; limit: number; offset: number }>(
      `/tokens/owner/${address}`,
      { params }
    ),
};

// ============================================================================
// Collections API
// ============================================================================

export interface Collection {
  id: string;
  chainId: number;
  address: string;
  name: string;
  symbol: string | null;
  description: string | null;
  imageUrl: string | null;
  bannerUrl: string | null;
  externalUrl: string | null;
  ownerAddress: string | null;
  isVerified: boolean;
  floorPrice: string | null;
  totalVolume: string | null;
  ownerCount: number | null;
  tokenCount: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionStats {
  floorPrice: string;
  totalVolume: string;
  ownerCount: number;
  tokenCount: number;
  activeListings: number;
}

export const collections = {
  get: (chainId: number, address: string) =>
    apiFetch<Collection>(`/collections/${chainId}/${address}`),

  list: (params?: { limit?: number; offset?: number }) =>
    apiFetch<{ collections: Collection[]; limit: number; offset: number }>(
      "/collections",
      { params }
    ),

  getStats: (chainId: number, address: string) =>
    apiFetch<CollectionStats>(`/collections/${chainId}/${address}/stats`),

  refreshStats: (chainId: number, address: string) =>
    apiFetch<{ success: boolean; message: string }>(
      `/collections/${chainId}/${address}/stats/refresh`,
      { method: "POST" }
    ),

  import: (chainId: number, address: string) =>
    apiFetch<Collection>("/collections/import", {
      method: "POST",
      body: JSON.stringify({ chainId, address }),
    }),
};

// ============================================================================
// Wallet API (Alchemy-powered NFT lookup)
// ============================================================================

export interface OwnedNFT {
  chainId: number;
  contractAddress: string;
  tokenId: string;
  tokenType: string;
  name: string;
  description: string;
  imageUrl: string;
  thumbnailUrl: string;
  tokenUri: string;
  balance: string;
  collection: {
    name: string;
    symbol: string;
    imageUrl: string;
    bannerUrl: string;
    floorPrice: number;
    isVerified: boolean;
  } | null;
}

export interface OwnedNFTsResponse {
  nfts: OwnedNFT[];
  totalCount: number;
  pageKey: string | null;
}

export const wallet = {
  getOwnedNFTs: (
    address: string,
    params?: { chainId?: number; pageKey?: string; pageSize?: number }
  ) =>
    apiFetch<OwnedNFTsResponse>(`/wallet/${address}/nfts`, { params }),

  getNFTMetadata: (chainId: number, contractAddress: string, tokenId: string) =>
    apiFetch<OwnedNFT>(`/wallet/nft/${chainId}/${contractAddress}/${tokenId}`),
};

// ============================================================================
// Bridge API
// ============================================================================

export interface BridgeTransfer {
  id: string;
  sourceChainId: number;
  destChainId: number;
  collectionAddress: string;
  tokenId: string;
  senderAddress: string;
  receiverAddress: string;
  lzGuid: string | null;
  sourceTxHash: string | null;
  destTxHash: string | null;
  nativeFee: string | null;
  status: "pending" | "sent" | "delivered" | "completed" | "failed";
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BridgeFeeEstimate {
  sourceChainId: number;
  destChainId: number;
  nativeFee: string;
  lzTokenFee: string;
  usdFee: string;
  gasLimit: number;
}

export interface BridgeDestination {
  chainId: number;
  chainName: string;
  wrappedCollection: string;
}

export interface TransferStatus {
  guid: string;
  status: "PENDING" | "INFLIGHT" | "CONFIRMING" | "DELIVERED" | "FAILED";
  sourceChainId: number;
  destChainId: number;
  sourceTxHash: string;
  destTxHash: string;
  createdAt: string;
  deliveredAt: string | null;
  confirmationsRequired: number;
  confirmationsCurrent: number;
}

export interface EstimateFeeParams {
  sourceChainId: number;
  destChainId: number;
  collectionAddress: string;
  tokenId: string;
}

export interface InitiateTransferParams {
  sourceChainId: number;
  destChainId: number;
  collectionAddress: string;
  tokenId: string;
  senderAddress: string;
  receiverAddress: string;
  lzGuid?: string;
  sourceTxHash?: string;
  nativeFee?: string;
}

export const bridge = {
  estimateFee: (params: EstimateFeeParams) =>
    apiFetch<{ estimate: BridgeFeeEstimate }>("/bridge/estimate", {
      method: "POST",
      body: JSON.stringify(params),
    }),

  initiateTransfer: (params: InitiateTransferParams) =>
    apiFetch<{ transfer: BridgeTransfer }>("/bridge/transfer", {
      method: "POST",
      body: JSON.stringify(params),
    }),

  getTransfer: (id: string) =>
    apiFetch<{ transfer: BridgeTransfer }>(`/bridge/transfer/${id}`),

  getTransferStatus: (id: string) =>
    apiFetch<{ status: TransferStatus }>(`/bridge/transfer/${id}/status`),

  updateTransferGuid: (id: string, lzGuid: string, sourceTxHash: string) =>
    apiFetch<{ transfer: BridgeTransfer }>(`/bridge/transfer/${id}/guid`, {
      method: "PATCH",
      body: JSON.stringify({ lzGuid, sourceTxHash }),
    }),

  getTransfers: (address: string, params?: { limit?: number; offset?: number }) =>
    apiFetch<{ transfers: BridgeTransfer[]; limit: number; offset: number }>(
      `/bridge/transfers/${address}`,
      { params }
    ),

  getDestinations: (chainId: number, collection: string) =>
    apiFetch<{ destinations: BridgeDestination[] }>(
      `/bridge/destinations/${chainId}/${collection}`
    ),
};

// ============================================================================
// Export
// ============================================================================

export const api = {
  listings,
  offers,
  auth,
  tokens,
  collections,
  wallet,
  bridge,
};

export { ApiError };
