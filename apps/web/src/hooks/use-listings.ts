/**
 * Listings Query Hooks
 *
 * React Query hooks for fetching listing data.
 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, Listing } from "@/lib/api";

// Query Keys
export const listingKeys = {
  all: ["listings"] as const,
  detail: (id: string) => [...listingKeys.all, "detail", id] as const,
  byToken: (chainId: number, collection: string, tokenId: string) =>
    [...listingKeys.all, "token", chainId, collection, tokenId] as const,
  byCollection: (chainId: number, collection: string) =>
    [...listingKeys.all, "collection", chainId, collection] as const,
};

/**
 * Hook to get a listing by ID
 */
export function useListing(id: string | undefined) {
  return useQuery({
    queryKey: listingKeys.detail(id ?? ""),
    queryFn: () => api.listings.get(id!),
    enabled: !!id,
    staleTime: 10 * 1000, // 10 seconds
  });
}

/**
 * Hook to get active listing for a token
 */
export function useTokenListing(
  chainId: number | undefined,
  collection: string | undefined,
  tokenId: string | undefined
) {
  return useQuery({
    queryKey: listingKeys.byToken(chainId ?? 0, collection ?? "", tokenId ?? ""),
    queryFn: () => api.listings.getByToken(chainId!, collection!, tokenId!),
    enabled: !!chainId && !!collection && !!tokenId,
    staleTime: 10 * 1000,
    retry: false, // Don't retry on 404 (no listing)
  });
}

/**
 * Hook to get listings by collection
 */
export function useCollectionListings(
  chainId: number | undefined,
  collection: string | undefined,
  options?: { limit?: number; offset?: number }
) {
  return useQuery({
    queryKey: [...listingKeys.byCollection(chainId ?? 0, collection ?? ""), options],
    queryFn: () => api.listings.listByCollection(chainId!, collection!, options),
    enabled: !!chainId && !!collection,
    staleTime: 10 * 1000,
  });
}

/**
 * Hook to invalidate listing queries
 */
export function useInvalidateListings() {
  const queryClient = useQueryClient();

  return {
    invalidateAll: () =>
      queryClient.invalidateQueries({ queryKey: listingKeys.all }),

    invalidateListing: (id: string) =>
      queryClient.invalidateQueries({ queryKey: listingKeys.detail(id) }),

    invalidateToken: (chainId: number, collection: string, tokenId: string) =>
      queryClient.invalidateQueries({
        queryKey: listingKeys.byToken(chainId, collection, tokenId),
      }),

    invalidateCollection: (chainId: number, collection: string) =>
      queryClient.invalidateQueries({
        queryKey: listingKeys.byCollection(chainId, collection),
      }),
  };
}
