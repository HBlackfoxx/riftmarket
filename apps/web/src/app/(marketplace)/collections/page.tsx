"use client";

/**
 * Collections Page
 *
 * Browse all NFT collections.
 */

import { useState } from "react";
import Link from "next/link";
import { useChainId } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useCollections } from "@/hooks/use-collection";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { formatPriceWithSymbol, truncateAddress } from "@/lib/format";

export default function CollectionsPage() {
  const chainId = useChainId();
  const [page, setPage] = useState(0);
  const limit = 20;

  const { data, isLoading, error } = useCollections({
    limit,
    offset: page * limit,
  });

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
              className="font-medium text-foreground"
            >
              Collections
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
          <h1 className="text-3xl font-bold text-foreground">Collections</h1>
          <p className="mt-2 text-muted-foreground">
            Browse and explore NFT collections
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8">
        {isLoading ? (
          <div className="flex h-64 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
          </div>
        ) : error ? (
          <div className="flex h-64 items-center justify-center">
            <p className="text-muted-foreground">Failed to load collections</p>
          </div>
        ) : data?.collections?.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center">
            <div className="mb-4 text-6xl">🖼️</div>
            <p className="text-lg font-medium text-foreground">No collections yet</p>
            <p className="text-muted-foreground">
              Collections will appear here once they are indexed
            </p>
          </div>
        ) : (
          <>
            {/* Collections Grid */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {data?.collections?.map((collection) => (
                <Link
                  key={collection.id}
                  href={`/collection/${collection.address}`}
                  className="group overflow-hidden rounded-xl border border-border bg-card transition-all hover:border-primary/50 hover:shadow-lg"
                >
                  {/* Collection Banner/Image */}
                  <div className="aspect-[3/2] overflow-hidden bg-muted">
                    {collection.bannerUrl || collection.imageUrl ? (
                      <img
                        src={collection.bannerUrl || collection.imageUrl || ""}
                        alt={collection.name}
                        className="h-full w-full object-cover transition-transform group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <div className="h-16 w-16 rounded-full bg-primary/20" />
                      </div>
                    )}
                  </div>

                  {/* Collection Info */}
                  <div className="p-4">
                    <div className="flex items-center gap-2">
                      {collection.imageUrl && (
                        <img
                          src={collection.imageUrl}
                          alt={collection.name}
                          className="h-10 w-10 rounded-full border-2 border-background object-cover"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-card-foreground group-hover:text-primary">
                          {collection.name}
                        </h3>
                        <p className="truncate text-xs text-muted-foreground">
                          {truncateAddress(collection.address)}
                        </p>
                      </div>
                      {collection.isVerified && (
                        <svg
                          className="h-5 w-5 flex-shrink-0 text-primary"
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

                    {/* Stats */}
                    <div className="mt-4 grid grid-cols-2 gap-4 border-t border-border pt-4">
                      <div>
                        <p className="text-xs text-muted-foreground">Floor</p>
                        <p className="font-medium text-card-foreground">
                          {collection.floorPrice
                            ? formatPriceWithSymbol(collection.floorPrice)
                            : "—"}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Volume</p>
                        <p className="font-medium text-card-foreground">
                          {collection.totalVolume
                            ? formatPriceWithSymbol(collection.totalVolume)
                            : "—"}
                        </p>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>

            {/* Pagination */}
            {data && data.collections.length >= limit && (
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
                  disabled={data.collections.length < limit}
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
  );
}
