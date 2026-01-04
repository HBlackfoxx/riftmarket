"use client";

/**
 * Collection Detail Page
 *
 * Displays collection details and lists all NFTs.
 */

import { useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { useChainId } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useCollection } from "@/hooks/use-collection";
import { useCollectionTokens } from "@/hooks/use-token";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { formatPriceWithSymbol, truncateAddress } from "@/lib/format";

export default function CollectionPage() {
  const params = useParams();
  const address = params.address as string;
  const chainId = useChainId();
  const [page, setPage] = useState(0);
  const limit = 20;

  const { data: collection, isLoading: collectionLoading } = useCollection(
    chainId,
    address
  );
  const { data: tokensData, isLoading: tokensLoading } = useCollectionTokens(
    chainId,
    address,
    { limit, offset: page * limit }
  );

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
              className="text-muted-foreground transition-colors hover:text-foreground"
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

      {/* Unverified Collection Warning */}
      {collection && !collection.isVerified && (
        <div className="border-b border-yellow-500/30 bg-yellow-500/10">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
            <svg
              className="h-5 w-5 flex-shrink-0 text-yellow-600 dark:text-yellow-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            <div className="flex-1">
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                Unverified Collection
              </p>
              <p className="text-xs text-yellow-700 dark:text-yellow-300">
                This collection has not been verified. Please verify the contract address before trading.
              </p>
            </div>
            <a
              href={`https://etherscan.io/address/${address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 rounded-lg border border-yellow-500/30 bg-yellow-500/20 px-3 py-1.5 text-xs font-medium text-yellow-800 transition-colors hover:bg-yellow-500/30 dark:text-yellow-200"
            >
              View on Explorer
            </a>
          </div>
        </div>
      )}

      {/* Collection Banner */}
      <div className="relative h-48 bg-muted md:h-64">
        {collection?.bannerUrl && (
          <img
            src={collection.bannerUrl}
            alt={collection.name}
            className="h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
      </div>

      {/* Collection Info */}
      <div className="relative mx-auto max-w-7xl px-4">
        {/* Avatar */}
        <div className="-mt-16 mb-4 md:-mt-20">
          <div className="h-24 w-24 overflow-hidden rounded-xl border-4 border-background bg-muted shadow-lg md:h-32 md:w-32">
            {collection?.imageUrl ? (
              <img
                src={collection.imageUrl}
                alt={collection.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <div className="h-12 w-12 rounded-full bg-primary/20" />
              </div>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="mb-8">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold text-foreground md:text-3xl">
              {collectionLoading ? (
                <div className="h-8 w-48 animate-pulse rounded bg-muted" />
              ) : (
                collection?.name || truncateAddress(address)
              )}
            </h1>
            {collection?.isVerified && (
              <svg
                className="h-6 w-6 text-primary"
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
          {collection?.description && (
            <p className="mt-2 max-w-2xl text-muted-foreground">
              {collection.description}
            </p>
          )}
          <p className="mt-2 font-mono text-sm text-muted-foreground">
            {truncateAddress(address)}
          </p>
        </div>

        {/* Stats */}
        <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">Floor Price</p>
            <p className="mt-1 text-xl font-bold text-card-foreground">
              {collection?.floorPrice
                ? formatPriceWithSymbol(collection.floorPrice)
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">Total Volume</p>
            <p className="mt-1 text-xl font-bold text-card-foreground">
              {collection?.totalVolume
                ? formatPriceWithSymbol(collection.totalVolume)
                : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">Items</p>
            <p className="mt-1 text-xl font-bold text-card-foreground">
              {collection?.tokenCount ?? "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-4">
            <p className="text-sm text-muted-foreground">Owners</p>
            <p className="mt-1 text-xl font-bold text-card-foreground">
              {collection?.ownerCount ?? "—"}
            </p>
          </div>
        </div>

        {/* NFT Grid */}
        <div className="pb-12">
          <h2 className="mb-4 text-lg font-semibold text-foreground">Items</h2>

          {tokensLoading ? (
            <div className="flex h-64 items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
            </div>
          ) : tokensData?.tokens?.length === 0 ? (
            <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-border bg-muted/50">
              <div className="mb-4 text-6xl">🖼️</div>
              <p className="text-lg font-medium text-foreground">No items yet</p>
              <p className="text-muted-foreground">
                NFTs in this collection will appear here
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {tokensData?.tokens?.map((token) => (
                  <Link
                    key={token.id}
                    href={`/collection/${address}/${token.tokenId}`}
                    className="group overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/50 hover:shadow-lg"
                  >
                    <div className="aspect-square overflow-hidden bg-muted">
                      {token.imageUrl ? (
                        <img
                          src={token.imageUrl}
                          alt={token.name || `#${token.tokenId}`}
                          className="h-full w-full object-cover transition-transform group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <span className="text-4xl text-muted-foreground">
                            #{token.tokenId}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="truncate font-medium text-card-foreground group-hover:text-primary">
                        {token.name || `#${token.tokenId}`}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        Token ID: {token.tokenId}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {tokensData && tokensData.tokens.length >= limit && (
                <div className="mt-8 flex justify-center gap-2">
                  <button
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                    disabled={page === 0}
                    className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Previous
                  </button>
                  <button
                    onClick={() => setPage((p) => p + 1)}
                    disabled={tokensData.tokens.length < limit}
                    className="rounded-lg border border-border bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
