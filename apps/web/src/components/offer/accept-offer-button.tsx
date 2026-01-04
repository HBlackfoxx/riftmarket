"use client";

/**
 * Accept Offer Button
 *
 * Button to accept an offer on an NFT you own.
 */

import { useState } from "react";
import { useAcceptOffer } from "@/hooks/use-accept-offer";
import { formatPriceWithSymbol, truncateAddress } from "@/lib/format";
import type { Offer } from "@/lib/api";

interface AcceptOfferButtonProps {
  offer: Offer;
  onSuccess?: () => void;
  className?: string;
}

export function AcceptOfferButton({
  offer,
  onSuccess,
  className = "",
}: AcceptOfferButtonProps) {
  const [showConfirm, setShowConfirm] = useState(false);

  const { acceptOffer, step, txHash, isLoading, error } = useAcceptOffer({
    onSuccess: () => {
      onSuccess?.();
      setShowConfirm(false);
    },
  });

  const handleAccept = async () => {
    try {
      await acceptOffer({ offer });
    } catch (err) {
      console.error("Failed to accept offer:", err);
    }
  };

  const getStepMessage = () => {
    switch (step) {
      case "approving":
        return "Approving NFT transfer...";
      case "accepting":
        return "Confirm in wallet...";
      case "confirming":
        return "Confirming...";
      default:
        return null;
    }
  };

  // Confirmation Modal
  if (showConfirm) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-background/80 backdrop-blur-sm"
          onClick={() => !isLoading && setShowConfirm(false)}
        />

        {/* Modal */}
        <div className="relative z-10 w-full max-w-sm rounded-lg bg-card border border-border shadow-lg p-6">
          <h3 className="text-lg font-semibold text-foreground mb-4">
            Accept Offer?
          </h3>

          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Offer Amount</span>
              <span className="text-primary font-bold">
                {formatPriceWithSymbol(offer.price, "WETH")}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">From</span>
              <span className="text-foreground font-mono">
                {truncateAddress(offer.makerAddress)}
              </span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm mb-4">
              {error.message}
            </div>
          )}

          {isLoading && getStepMessage() && (
            <div className="p-3 rounded-md bg-primary/10 text-primary text-sm flex items-center gap-2 mb-4">
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              {getStepMessage()}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleAccept}
              disabled={isLoading}
              className="flex-1 py-2 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50 transition-colors"
            >
              {isLoading ? "Processing..." : "Accept"}
            </button>
            <button
              onClick={() => setShowConfirm(false)}
              disabled={isLoading}
              className="flex-1 py-2 px-4 rounded-md border border-border text-foreground hover:bg-accent transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className={`py-2 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors ${className}`}
    >
      Accept
    </button>
  );
}
