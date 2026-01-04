"use client";

/**
 * My NFTs Page
 *
 * Display NFTs owned by the connected wallet.
 * Uses Alchemy API to fetch owned NFTs across supported chains.
 */

import { useState } from "react";
import Link from "next/link";
import { useAccount, useChainId } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useOwnedNFTs } from "@/hooks/use-wallet-nfts";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { CreateListingModal } from "@/components/listing/create-listing-modal";
import { truncateAddress } from "@/lib/format";

// Chain options for filtering
const CHAIN_OPTIONS = [
  { id: 1, name: "Ethereum" },
  { id: 8453, name: "Base" },
  { id: 42161, name: "Arbitrum" },
  { id: 10, name: "Optimism" },
  { id: 137, name: "Polygon" },
  { id: 11155111, name: "Sepolia" },
];

export default function MyNFTsPage() {
  const { address, isConnected } = useAccount();
  const connectedChainId = useChainId();
  const [selectedChainId, setSelectedChainId] = useState<number | undefined>(undefined);
  const [listingNFT, setListingNFT] = useState<{
    chainId: number;
    contractAddress: string;
    tokenId: string;
    name: string;
    imageUrl: string;
  } | null>(null);

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useOwnedNFTs(address, {
    chainId: selectedChainId,
    pageSize: 20,
  });

  // Flatten all pages into a single array
  const nfts = data?.pages.flatMap((page) => page.nfts) ?? [];
  const totalCount = data?.pages[0]?.totalCount ?? 0;

  const handleListNFT = (nft: {
    chainId: number;
    contractAddress: string;
    tokenId: string;
    name: string;
    imageUrl: string;
  }) => {
    setListingNFT(nft);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <Link href="/" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary" />
              <span className="text-xl font-bold text-foreground">Riftmarket</span>
            </Link>
          </div>
          <nav className="hidden items-center gap-6 md:flex">
            <Link
              href="/explore"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Explore
            </Link>
            <Link
              href="/collections"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Collections
            </Link>
            <Link
              href="/my-nfts"
              className="font-medium text-foreground"
            >
              My NFTs
            </Link>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <ConnectButton />
          </div>
        </div>
      </header>

      {/* Page Header */}
      <div className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-8">
          <h1 className="text-3xl font-bold text-foreground">My NFTs</h1>
          <p className="mt-2 text-muted-foreground">
            {isConnected
              ? `View and manage your NFT collection`
              : "Connect your wallet to view your NFTs"}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8">
        {!isConnected ? (
          <div className="flex h-64 flex-col items-center justify-center">
            <div className="mb-4 text-6xl">🔗</div>
            <p className="mb-4 text-lg font-medium text-foreground">
              Connect your wallet to view your NFTs
            </p>
            <ConnectButton />
          </div>
        ) : (
          <>
            {/* Filters */}
            <div className="mb-6 flex flex-wrap items-center gap-4">
              {/* Chain Filter */}
              <div className="flex items-center gap-2">
                <span className="text-sm text-muted-foreground">Chain:</span>
                <select
                  value={selectedChainId ?? ""}
                  onChange={(e) =>
                    setSelectedChainId(
                      e.target.value ? Number(e.target.value) : undefined
                    )
                  }
                  className="rounded-lg border border-border bg-secondary px-3 py-2 text-sm text-foreground"
                >
                  <option value="">All Chains</option>
                  {CHAIN_OPTIONS.map((chain) => (
                    <option key={chain.id} value={chain.id}>
                      {chain.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Total Count */}
              {!isLoading && (
                <span className="text-sm text-muted-foreground">
                  {totalCount} NFT{totalCount !== 1 ? "s" : ""} found
                </span>
              )}
            </div>

            {/* Loading State */}
            {isLoading ? (
              <div className="flex h-64 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
              </div>
            ) : error ? (
              <div className="flex h-64 flex-col items-center justify-center">
                <div className="mb-4 text-6xl">⚠️</div>
                <p className="text-lg font-medium text-foreground">
                  Failed to load NFTs
                </p>
                <p className="text-muted-foreground">
                  {error instanceof Error ? error.message : "Please try again later"}
                </p>
              </div>
            ) : nfts.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center">
                <div className="mb-4 text-6xl">🖼️</div>
                <p className="text-lg font-medium text-foreground">No NFTs found</p>
                <p className="text-muted-foreground">
                  {selectedChainId
                    ? "Try selecting a different chain"
                    : "Your wallet doesn't own any NFTs on supported chains"}
                </p>
              </div>
            ) : (
              <>
                {/* NFT Grid */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                  {nfts.map((nft, index) => (
                    <div
                      key={`${nft.contractAddress}-${nft.tokenId}-${index}`}
                      className="group overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/50 hover:shadow-lg"
                    >
                      {/* NFT Image */}
                      <Link
                        href={`/collection/${nft.contractAddress}/${nft.tokenId}`}
                        className="block aspect-square overflow-hidden bg-muted"
                      >
                        {nft.imageUrl || nft.thumbnailUrl ? (
                          <img
                            src={nft.thumbnailUrl || nft.imageUrl}
                            alt={nft.name || `#${nft.tokenId}`}
                            className="h-full w-full object-cover transition-transform group-hover:scale-105"
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center">
                            <span className="text-4xl">🖼️</span>
                          </div>
                        )}
                      </Link>

                      {/* NFT Info */}
                      <div className="p-3">
                        {/* Collection Name */}
                        <div className="flex items-center gap-1">
                          <p className="truncate text-xs text-muted-foreground">
                            {nft.collection?.name || truncateAddress(nft.contractAddress)}
                          </p>
                          {nft.collection?.isVerified && (
                            <svg
                              className="h-3.5 w-3.5 flex-shrink-0 text-primary"
                              fill="currentColor"
                              viewBox="0 0 20 20"
                            >
                              <path
                                fillRule="evenodd"
                                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                                clipRule="evenodd"
                              />
                            </svg>
                          )}
                        </div>

                        {/* NFT Name */}
                        <Link
                          href={`/collection/${nft.contractAddress}/${nft.tokenId}`}
                          className="mt-1 block truncate font-medium text-card-foreground hover:text-primary"
                        >
                          {nft.name || `#${nft.tokenId}`}
                        </Link>

                        {/* Token Type Badge */}
                        <div className="mt-2 flex items-center justify-between">
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                            {nft.tokenType}
                          </span>
                          {nft.balance && Number(nft.balance) > 1 && (
                            <span className="text-xs text-muted-foreground">
                              x{nft.balance}
                            </span>
                          )}
                        </div>

                        {/* List Button */}
                        <button
                          onClick={() =>
                            handleListNFT({
                              chainId: nft.chainId,
                              contractAddress: nft.contractAddress,
                              tokenId: nft.tokenId,
                              name: nft.name || `#${nft.tokenId}`,
                              imageUrl: nft.imageUrl || nft.thumbnailUrl || "",
                            })
                          }
                          className="mt-3 w-full rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                          List for Sale
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Load More */}
                {hasNextPage && (
                  <div className="mt-8 flex justify-center">
                    <button
                      onClick={() => fetchNextPage()}
                      disabled={isFetchingNextPage}
                      className="rounded-lg border border-border bg-secondary px-6 py-3 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {isFetchingNextPage ? (
                        <span className="flex items-center gap-2">
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
                          Loading...
                        </span>
                      ) : (
                        "Load More"
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>

      {/* Create Listing Modal */}
      {listingNFT && (
        <CreateListingModal
          isOpen={!!listingNFT}
          onClose={() => setListingNFT(null)}
          nft={{
            chainId: listingNFT.chainId,
            collectionAddress: listingNFT.contractAddress,
            tokenId: listingNFT.tokenId,
            name: listingNFT.name,
            imageUrl: listingNFT.imageUrl,
          }}
        />
      )}
    </div>
  );
}
