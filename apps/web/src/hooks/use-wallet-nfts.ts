/**
 * Wallet NFT Hooks
 *
 * Hooks for fetching owned NFTs via Alchemy API.
 */

import { useQuery, useInfiniteQuery } from "@tanstack/react-query";
import { api, OwnedNFT, OwnedNFTsResponse } from "@/lib/api";

// Query keys
const walletKeys = {
  all: ["wallet"] as const,
  nfts: (address: string, chainId?: number) =>
    [...walletKeys.all, "nfts", address, chainId] as const,
  nft: (chainId: number, contractAddress: string, tokenId: string) =>
    [...walletKeys.all, "nft", chainId, contractAddress, tokenId] as const,
};

/**
 * Get owned NFTs for a wallet address with infinite scrolling
 */
export function useOwnedNFTs(
  address: string | undefined,
  options?: { chainId?: number; pageSize?: number }
) {
  const pageSize = options?.pageSize ?? 20;

  return useInfiniteQuery({
    queryKey: walletKeys.nfts(address ?? "", options?.chainId),
    queryFn: async ({ pageParam }) => {
      if (!address) throw new Error("Address required");
      return api.wallet.getOwnedNFTs(address, {
        chainId: options?.chainId,
        pageKey: pageParam as string | undefined,
        pageSize,
      });
    },
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.pageKey || undefined,
    enabled: !!address,
    staleTime: 30 * 1000, // 30 seconds
  });
}

/**
 * Get owned NFTs as a flat list (non-infinite)
 */
export function useOwnedNFTsList(
  address: string | undefined,
  options?: { chainId?: number; pageSize?: number }
) {
  return useQuery({
    queryKey: [...walletKeys.nfts(address ?? "", options?.chainId), "list"],
    queryFn: async () => {
      if (!address) throw new Error("Address required");
      return api.wallet.getOwnedNFTs(address, {
        chainId: options?.chainId,
        pageSize: options?.pageSize ?? 100,
      });
    },
    enabled: !!address,
    staleTime: 30 * 1000,
  });
}

/**
 * Get metadata for a specific NFT
 */
export function useNFTMetadata(
  chainId: number | undefined,
  contractAddress: string | undefined,
  tokenId: string | undefined
) {
  return useQuery({
    queryKey: walletKeys.nft(chainId ?? 0, contractAddress ?? "", tokenId ?? ""),
    queryFn: () => {
      if (!chainId || !contractAddress || !tokenId) {
        throw new Error("Missing parameters");
      }
      return api.wallet.getNFTMetadata(chainId, contractAddress, tokenId);
    },
    enabled: !!chainId && !!contractAddress && !!tokenId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}
