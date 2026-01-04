"use client";

/**
 * Offer List
 *
 * Displays a list of offers for an NFT.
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
      <div className="p-6 rounded-lg bg-muted/50 border border-border text-center">
        <p className="text-muted-foreground">No offers yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {offers.map((offer) => {
        const endTime = new Date(offer.endTime).getTime() / 1000;
        const expired = isExpired(endTime);
        const isActive = offer.status === "active" && !expired;
        const isMaker = currentUserAddress?.toLowerCase() === offer.makerAddress.toLowerCase();

        return (
          <div
            key={offer.id}
            className="p-4 rounded-lg bg-card border border-border flex items-center justify-between gap-4"
          >
            {/* Offer Details */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <span className="text-lg font-bold text-primary">
                  {formatPriceWithSymbol(offer.price, "WETH")}
                </span>
                <span
                  className={`text-xs px-2 py-0.5 rounded ${
                    isActive
                      ? "bg-chart-1/10 text-chart-1"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {isActive ? "Active" : expired ? "Expired" : offer.status}
                </span>
              </div>
              <div className="flex items-center gap-4 text-sm text-muted-foreground">
                <span>
                  From:{" "}
                  <span className="font-mono text-foreground">
                    {truncateAddress(offer.makerAddress)}
                  </span>
                </span>
                {isActive && (
                  <span>Expires {formatRelativeTime(endTime)}</span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              {isActive && isOwner && !isMaker && (
                <AcceptOfferButton offer={offer} onSuccess={onAcceptSuccess} />
              )}
              {isActive && isMaker && (
                <CancelOfferButton offer={offer} onSuccess={onCancelSuccess} />
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
