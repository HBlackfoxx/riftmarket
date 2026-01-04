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
// Export
// ============================================================================

export const api = {
  listings,
  offers,
  auth,
};

export { ApiError };
