"use client";

/**
 * Offer List
 *
 * Displays a list of offers for an NFT with enhanced styling.
 */

import { formatPriceWithSymbol, formatRelativeTime, truncateAddress, isExpired } from "@/lib/format";
import { AcceptOfferButton } from "./accept-offer-button";
import { CancelOfferButton } from "./cancel-offer-button";
import type { Offer } from "@/lib/api";

interface OfferListProps {
  offers: Offer[];
  isOwner?: boolean;
  currentUserAddress?: string;
  onAcceptSuccess?: () => void;
  onCancelSuccess?: () => void;
}

export function OfferList({
  offers,
  isOwner = false,
  currentUserAddress,
  onAcceptSuccess,
  onCancelSuccess,
}: OfferListProps) {
  if (offers.length === 0) {
    return (
      <div className="flex h-32 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30">
        <svg
          className="mb-2 h-8 w-8 text-muted-foreground/50"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
          />
        </svg>
        <p className="text-sm text-muted-foreground">No offers yet</p>
        <p className="mt-1 text-xs text-muted-foreground/70">
          Be the first to make an offer
        </p>
      </div>
    );
  }

  // Sort offers by price (highest first)
  const sortedOffers = [...offers].sort((a, b) => {
    const priceA = BigInt(a.price);
    const priceB = BigInt(b.price);
    return priceB > priceA ? 1 : priceB < priceA ? -1 : 0;
  });

  return (
    <div className="space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between px-2 pb-2 text-xs font-medium text-muted-foreground">
        <span>Price</span>
        <span>Expiration</span>
      </div>

      {/* Offers */}
      {sortedOffers.map((offer, index) => {
        const endTime = new Date(offer.endTime).getTime() / 1000;
        const expired = isExpired(endTime);
        const isActive = offer.status === "active" && !expired;
        const isMaker = currentUserAddress?.toLowerCase() === offer.makerAddress.toLowerCase();
        const isHighest = index === 0 && isActive;

        return (
          <div
            key={offer.id}
            className={`group relative overflow-hidden rounded-lg border transition-all duration-200 ${
              isActive
                ? "border-border bg-card hover:border-primary/30 hover:bg-accent/30"
                : "border-border/50 bg-muted/30 opacity-60"
            } ${isHighest ? "ring-1 ring-primary/20" : ""}`}
          >
            {/* Highest Offer Badge */}
            {isHighest && (
              <div className="absolute -right-8 top-2 rotate-45 bg-primary px-8 py-0.5 text-[10px] font-medium text-primary-foreground">
                BEST
              </div>
            )}

            <div className="flex items-center gap-4 p-4">
              {/* Price & Maker */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3">
                  {/* WETH Icon */}
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10">
                    <svg
                      className="h-4 w-4 text-primary"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M12 1.75l-6.25 10.5L12 16l6.25-3.75L12 1.75zM5.75 13.5L12 22.25l6.25-8.75L12 17.25l-6.25-3.75z" />
                    </svg>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg font-bold text-foreground">
                        {formatPriceWithSymbol(offer.price, "WETH")}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                          isActive
                            ? "bg-chart-1/10 text-chart-1"
                            : expired
                            ? "bg-destructive/10 text-destructive"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {isActive ? "Active" : expired ? "Expired" : offer.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      from{" "}
                      <a
                        href={`/${offer.makerAddress}`}
                        className="font-mono text-foreground transition-colors hover:text-primary"
                      >
                        {truncateAddress(offer.makerAddress)}
                      </a>
                      {isMaker && (
                        <span className="ml-1.5 rounded bg-secondary px-1.5 py-0.5 text-[10px] text-secondary-foreground">
                          You
                        </span>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Expiration & Actions */}
              <div className="flex items-center gap-4">
                {isActive && (
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">
                      {formatRelativeTime(endTime)}
                    </p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex gap-2">
                  {isActive && isOwner && !isMaker && (
                    <AcceptOfferButton offer={offer} onSuccess={onAcceptSuccess} />
                  )}
                  {isActive && isMaker && (
                    <CancelOfferButton offer={offer} onSuccess={onCancelSuccess} />
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {/* Summary */}
      <div className="mt-4 flex items-center justify-between rounded-lg border border-dashed border-border bg-muted/20 px-4 py-3 text-xs text-muted-foreground">
        <span>{offers.filter(o => o.status === "active").length} active offers</span>
        <span>
          Floor:{" "}
          <span className="font-medium text-foreground">
            {formatPriceWithSymbol(
              Math.min(...offers.map(o => Number(o.price))).toString(),
              "WETH"
            )}
          </span>
        </span>
      </div>
    </div>
  );
}
