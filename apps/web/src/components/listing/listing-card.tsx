"use client";

/**
 * Listing Card
 *
 * Displays listing information with price and expiration.
 */

import { formatPriceWithSymbol, formatRelativeTime, isExpired } from "@/lib/format";
import { truncateAddress } from "@/lib/format";
import type { Listing } from "@/lib/api";

interface ListingCardProps {
  listing: Listing;
  showMaker?: boolean;
  onBuy?: () => void;
  onCancel?: () => void;
  isOwner?: boolean;
}

export function ListingCard({
  listing,
  showMaker = false,
  onBuy,
  onCancel,
  isOwner = false,
}: ListingCardProps) {
  const endTime = new Date(listing.endTime).getTime() / 1000;
  const expired = isExpired(endTime);
  const isActive = listing.status === "active" && !expired;

  return (
    <div className="p-4 rounded-lg bg-card border border-border">
      {/* Price */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-muted-foreground">Price</span>
        <span className="text-lg font-bold text-primary">
          {formatPriceWithSymbol(listing.price)}
        </span>
      </div>

      {/* Status */}
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-muted-foreground">Status</span>
        <span
          className={`text-sm font-medium ${
            isActive
              ? "text-chart-1"
              : listing.status === "filled"
              ? "text-muted-foreground"
              : "text-destructive"
          }`}
        >
          {listing.status === "active" && !expired
            ? "Active"
            : listing.status === "filled"
            ? "Sold"
            : listing.status === "cancelled"
            ? "Cancelled"
            : "Expired"}
        </span>
      </div>

      {/* Expiration */}
      {isActive && (
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-muted-foreground">Expires</span>
          <span className="text-sm text-foreground">
            {formatRelativeTime(endTime)}
          </span>
        </div>
      )}

      {/* Maker */}
      {showMaker && (
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-muted-foreground">Seller</span>
          <span className="text-sm text-foreground font-mono">
            {truncateAddress(listing.makerAddress)}
          </span>
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 mt-4">
        {isActive && !isOwner && onBuy && (
          <button
            onClick={onBuy}
            className="flex-1 py-2 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
          >
            Buy Now
          </button>
        )}
        {isActive && isOwner && onCancel && (
          <button
            onClick={onCancel}
            className="flex-1 py-2 px-4 rounded-md border border-border text-foreground font-medium hover:bg-accent transition-colors"
          >
            Cancel Listing
          </button>
        )}
      </div>
    </div>
  );
}
