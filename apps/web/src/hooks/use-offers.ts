/**
 * Offers Query Hooks
 *
 * React Query hooks for fetching offer data.
 */

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, Offer } from "@/lib/api";

// Query Keys
export const offerKeys = {
  all: ["offers"] as const,
  detail: (id: string) => [...offerKeys.all, "detail", id] as const,
  byToken: (chainId: number, collection: string, tokenId: string) =>
    [...offerKeys.all, "token", chainId, collection, tokenId] as const,
  byCollection: (chainId: number, collection: string) =>
    [...offerKeys.all, "collection", chainId, collection] as const,
  byMaker: (address: string) => [...offerKeys.all, "maker", address] as const,
  highest: (chainId: number, collection: string, tokenId: string) =>
    [...offerKeys.all, "highest", chainId, collection, tokenId] as const,
};

/**
 * Hook to get an offer by ID
 */
export function useOffer(id: string | undefined) {
  return useQuery({
    queryKey: offerKeys.detail(id ?? ""),
    queryFn: () => api.offers.get(id!),
    enabled: !!id,
    staleTime: 10 * 1000,
  });
}

/**
 * Hook to get offers for a token
 */
export function useTokenOffers(
  chainId: number | undefined,
  collection: string | undefined,
  tokenId: string | undefined,
  options?: { limit?: number; offset?: number }
) {
  return useQuery({
    queryKey: [...offerKeys.byToken(chainId ?? 0, collection ?? "", tokenId ?? ""), options],
    queryFn: () => api.offers.listByToken(chainId!, collection!, tokenId!, options),
    enabled: !!chainId && !!collection && !!tokenId,
    staleTime: 10 * 1000,
  });
}

/**
 * Hook to get collection offers
 */
export function useCollectionOffers(
  chainId: number | undefined,
  collection: string | undefined,
  options?: { limit?: number; offset?: number }
) {
  return useQuery({
    queryKey: [...offerKeys.byCollection(chainId ?? 0, collection ?? ""), options],
    queryFn: () => api.offers.listByCollection(chainId!, collection!, options),
    enabled: !!chainId && !!collection,
    staleTime: 10 * 1000,
  });
}

/**
 * Hook to get offers made by a user
 */
export function useMakerOffers(
  address: string | undefined,
  options?: { limit?: number; offset?: number }
) {
  return useQuery({
    queryKey: [...offerKeys.byMaker(address ?? ""), options],
    queryFn: () => api.offers.listByMaker(address!, options),
    enabled: !!address,
    staleTime: 30 * 1000,
  });
}

/**
 * Hook to get the highest offer for a token
 */
export function useHighestOffer(
  chainId: number | undefined,
  collection: string | undefined,
  tokenId: string | undefined
) {
  return useQuery({
    queryKey: offerKeys.highest(chainId ?? 0, collection ?? "", tokenId ?? ""),
    queryFn: () => api.offers.getHighest(chainId!, collection!, tokenId!),
    enabled: !!chainId && !!collection && !!tokenId,
    staleTime: 10 * 1000,
    retry: false, // Don't retry on 404 (no offers)
  });
}

/**
 * Hook to invalidate offer queries
 */
export function useInvalidateOffers() {
  const queryClient = useQueryClient();

  return {
    invalidateAll: () =>
      queryClient.invalidateQueries({ queryKey: offerKeys.all }),

    invalidateOffer: (id: string) =>
      queryClient.invalidateQueries({ queryKey: offerKeys.detail(id) }),

    invalidateToken: (chainId: number, collection: string, tokenId: string) => {
      queryClient.invalidateQueries({
        queryKey: offerKeys.byToken(chainId, collection, tokenId),
      });
      queryClient.invalidateQueries({
        queryKey: offerKeys.highest(chainId, collection, tokenId),
      });
    },

    invalidateCollection: (chainId: number, collection: string) =>
      queryClient.invalidateQueries({
        queryKey: offerKeys.byCollection(chainId, collection),
      }),

    invalidateMaker: (address: string) =>
      queryClient.invalidateQueries({ queryKey: offerKeys.byMaker(address) }),
  };
}
