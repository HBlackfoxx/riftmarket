/**
 * Collection Hooks
 *
 * Hooks for fetching collection data.
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, Collection, CollectionStats } from "@/lib/api";

// Query keys
const collectionKeys = {
  all: ["collections"] as const,
  list: () => [...collectionKeys.all, "list"] as const,
  byAddress: (chainId: number, address: string) =>
    [...collectionKeys.all, chainId, address] as const,
  stats: (chainId: number, address: string) =>
    [...collectionKeys.all, "stats", chainId, address] as const,
};

/**
 * Get a single collection by address
 */
export function useCollection(chainId: number, address: string) {
  return useQuery({
    queryKey: collectionKeys.byAddress(chainId, address),
    queryFn: () => api.collections.get(chainId, address),
    enabled: !!chainId && !!address,
    staleTime: 60 * 1000, // 1 minute
  });
}

/**
 * List all collections
 */
export function useCollections(options?: { limit?: number; offset?: number }) {
  return useQuery({
    queryKey: [...collectionKeys.list(), options],
    queryFn: () => api.collections.list(options),
    staleTime: 60 * 1000,
  });
}

/**
 * Get collection stats
 */
export function useCollectionStats(chainId: number, address: string) {
  return useQuery({
    queryKey: collectionKeys.stats(chainId, address),
    queryFn: () => api.collections.getStats(chainId, address),
    enabled: !!chainId && !!address,
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * Refresh collection stats
 */
export function useRefreshCollectionStats() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ chainId, address }: { chainId: number; address: string }) =>
      api.collections.refreshStats(chainId, address),
    onSuccess: (_, { chainId, address }) => {
      // Invalidate stats and collection queries
      queryClient.invalidateQueries({
        queryKey: collectionKeys.stats(chainId, address),
      });
      queryClient.invalidateQueries({
        queryKey: collectionKeys.byAddress(chainId, address),
      });
    },
  });
}

/**
 * Invalidate collection queries
 */
export function useInvalidateCollections() {
  const queryClient = useQueryClient();

  return {
    invalidateCollection: (chainId: number, address: string) => {
      queryClient.invalidateQueries({
        queryKey: collectionKeys.byAddress(chainId, address),
      });
    },
    invalidateStats: (chainId: number, address: string) => {
      queryClient.invalidateQueries({
        queryKey: collectionKeys.stats(chainId, address),
      });
    },
    invalidateAll: () => {
      queryClient.invalidateQueries({
        queryKey: collectionKeys.all,
      });
    },
  };
}

/**
 * Import a collection by contract address
 */
export function useImportCollection() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ chainId, address }: { chainId: number; address: string }) =>
      api.collections.import(chainId, address),
    onSuccess: (collection) => {
      // Invalidate collection list
      queryClient.invalidateQueries({
        queryKey: collectionKeys.list(),
      });
      // Add the new collection to cache
      queryClient.setQueryData(
        collectionKeys.byAddress(collection.chainId, collection.address),
        collection
      );
    },
  });
}
