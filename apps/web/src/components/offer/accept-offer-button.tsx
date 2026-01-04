"use client";

/**
 * Accept Offer Button
 *
 * Button to accept an offer on an NFT you own with confirmation modal.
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
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-background/80 backdrop-blur-sm"
          onClick={() => !isLoading && setShowConfirm(false)}
        />

        {/* Modal */}
        <div className="relative z-10 w-full max-w-sm overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h3 className="text-lg font-semibold text-card-foreground">
              Accept Offer
            </h3>
            {!isLoading && (
              <button
                onClick={() => setShowConfirm(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>

          <div className="p-6">
            {/* Offer Summary */}
            <div className="mb-6 rounded-lg border border-border bg-muted/50 p-4">
              <div className="mb-3 flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <svg
                    className="h-5 w-5 text-primary"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 1.75l-6.25 10.5L12 16l6.25-3.75L12 1.75zM5.75 13.5L12 22.25l6.25-8.75L12 17.25l-6.25-3.75z" />
                  </svg>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">You will receive</p>
                  <p className="text-2xl font-bold text-primary">
                    {formatPriceWithSymbol(offer.price, "WETH")}
                  </p>
                </div>
              </div>

              <div className="border-t border-border pt-3">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">From</span>
                  <a
                    href={`/${offer.makerAddress}`}
                    className="font-mono text-foreground hover:text-primary"
                  >
                    {truncateAddress(offer.makerAddress)}
                  </a>
                </div>
              </div>
            </div>

            {/* Warning */}
            <div className="mb-6 rounded-lg border border-chart-4/30 bg-chart-4/10 p-3">
              <div className="flex gap-2">
                <svg
                  className="mt-0.5 h-4 w-4 flex-shrink-0 text-chart-4"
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
                <p className="text-xs text-chart-4">
                  Accepting this offer will transfer your NFT to the buyer. This action cannot be undone.
                </p>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                {error.message}
              </div>
            )}

            {/* Step Message */}
            {isLoading && getStepMessage() && (
              <div className="mb-4 flex items-center gap-3 rounded-lg border border-primary/50 bg-primary/10 p-3 text-sm text-primary">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
                {getStepMessage()}
              </div>
            )}

            {/* Actions */}
            <div className="flex gap-3">
              <button
                onClick={handleAccept}
                disabled={isLoading}
                className="flex-1 rounded-lg bg-chart-1 py-3 px-4 font-medium text-white transition-colors hover:bg-chart-1/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? "Processing..." : "Accept Offer"}
              </button>
              <button
                onClick={() => setShowConfirm(false)}
                disabled={isLoading}
                className="flex-1 rounded-lg border border-border bg-secondary py-3 px-4 font-medium text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className={`rounded-lg bg-chart-1 py-2 px-4 text-sm font-medium text-white transition-colors hover:bg-chart-1/90 ${className}`}
    >
      Accept
    </button>
  );
}
