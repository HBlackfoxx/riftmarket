/**
 * Token Hooks
 *
 * Hooks for fetching token data.
 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, Token } from "@/lib/api";

// Query keys
const tokenKeys = {
  all: ["tokens"] as const,
  byId: (chainId: number, collection: string, tokenId: string) =>
    [...tokenKeys.all, chainId, collection, tokenId] as const,
  byCollection: (chainId: number, collection: string) =>
    [...tokenKeys.all, "collection", chainId, collection] as const,
  byOwner: (address: string) =>
    [...tokenKeys.all, "owner", address] as const,
};

/**
 * Get a single token by ID
 */
export function useToken(chainId: number, collection: string, tokenId: string) {
  return useQuery({
    queryKey: tokenKeys.byId(chainId, collection, tokenId),
    queryFn: () => api.tokens.get(chainId, collection, tokenId),
    enabled: !!chainId && !!collection && !!tokenId,
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * List tokens by collection
 */
export function useCollectionTokens(
  chainId: number,
  collection: string,
  options?: { limit?: number; offset?: number }
) {
  return useQuery({
    queryKey: [...tokenKeys.byCollection(chainId, collection), options],
    queryFn: () => api.tokens.listByCollection(chainId, collection, options),
    enabled: !!chainId && !!collection,
    staleTime: 30 * 1000,
  });
}

/**
 * List tokens by owner
 */
export function useOwnerTokens(
  address: string,
  options?: { limit?: number; offset?: number }
) {
  return useQuery({
    queryKey: [...tokenKeys.byOwner(address), options],
    queryFn: () => api.tokens.listByOwner(address, options),
    enabled: !!address,
    staleTime: 30 * 1000,
  });
}

/**
 * Invalidate token queries
 */
export function useInvalidateTokens() {
  const queryClient = useQueryClient();

  return {
    invalidateToken: (chainId: number, collection: string, tokenId: string) => {
      queryClient.invalidateQueries({
        queryKey: tokenKeys.byId(chainId, collection, tokenId),
      });
    },
    invalidateCollection: (chainId: number, collection: string) => {
      queryClient.invalidateQueries({
        queryKey: tokenKeys.byCollection(chainId, collection),
      });
    },
    invalidateOwner: (address: string) => {
      queryClient.invalidateQueries({
        queryKey: tokenKeys.byOwner(address),
      });
    },
    invalidateAll: () => {
      queryClient.invalidateQueries({
        queryKey: tokenKeys.all,
      });
    },
  };
}
