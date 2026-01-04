"use client";

/**
 * Make Offer Modal
 *
 * Modal for creating an offer on an NFT.
 */

import { useState } from "react";
import { useCreateOffer } from "@/hooks/use-create-offer";
import { parsePrice, formatPriceWithSymbol } from "@/lib/format";

// WETH address on mainnet (would need to be configured per chain)
const WETH_ADDRESS = "0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2" as const;

interface MakeOfferModalProps {
  isOpen: boolean;
  onClose: () => void;
  collection: `0x${string}`;
  tokenId: bigint;
  tokenName?: string;
  tokenImage?: string;
  floorPrice?: string;
}

const DURATION_OPTIONS = [
  { label: "1 day", days: 1 },
  { label: "3 days", days: 3 },
  { label: "7 days", days: 7 },
  { label: "14 days", days: 14 },
  { label: "30 days", days: 30 },
];

export function MakeOfferModal({
  isOpen,
  onClose,
  collection,
  tokenId,
  tokenName,
  tokenImage,
  floorPrice,
}: MakeOfferModalProps) {
  const [price, setPrice] = useState("");
  const [duration, setDuration] = useState(7);

  const { createOffer, step, isLoading, error } = useCreateOffer({
    onSuccess: () => {
      onClose();
      setPrice("");
      setDuration(7);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!price) return;

    try {
      const priceWei = parsePrice(price);
      await createOffer({
        collection,
        tokenId,
        price: priceWei,
        paymentToken: WETH_ADDRESS,
        durationDays: duration,
      });
    } catch (err) {
      console.error("Failed to create offer:", err);
    }
  };

  if (!isOpen) return null;

  const getStepMessage = () => {
    switch (step) {
      case "approving":
        return "Approving WETH spending...";
      case "signing":
        return "Sign the offer in your wallet...";
      case "submitting":
        return "Submitting offer...";
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold text-card-foreground">Make Offer</h2>
          <button
            onClick={onClose}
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
        </div>

        <div className="p-6">
          {/* Token Preview */}
          {(tokenImage || tokenName) && (
            <div className="mb-6 flex items-center gap-4 rounded-lg border border-border bg-muted/50 p-4">
              {tokenImage && (
                <div className="h-16 w-16 overflow-hidden rounded-lg bg-muted">
                  <img
                    src={tokenImage}
                    alt={tokenName || "NFT"}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <div>
                <p className="font-medium text-card-foreground">
                  {tokenName || `#${tokenId}`}
                </p>
                <p className="text-sm text-muted-foreground">
                  Token ID: {tokenId.toString()}
                </p>
              </div>
            </div>
          )}

          {/* Floor Price Reference */}
          {floorPrice && (
            <div className="mb-6 rounded-lg border border-border bg-muted/30 p-3">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Floor Price</span>
                <span className="font-medium text-card-foreground">
                  {formatPriceWithSymbol(floorPrice)}
                </span>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Price Input */}
            <div>
              <label
                htmlFor="offerPrice"
                className="mb-2 block text-sm font-medium text-card-foreground"
              >
                Offer Amount
              </label>
              <div className="relative">
                <input
                  id="offerPrice"
                  type="text"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full rounded-lg border border-input bg-background px-4 py-3 pr-20 text-foreground placeholder:text-muted-foreground focus:border-ring focus:outline-none focus:ring-2 focus:ring-ring/20"
                  disabled={isLoading}
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                  WETH
                </span>
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                Offers are made in WETH (Wrapped ETH)
              </p>
            </div>

            {/* Duration Selection */}
            <div>
              <label className="mb-2 block text-sm font-medium text-card-foreground">
                Offer Expires In
              </label>
              <div className="grid grid-cols-5 gap-2">
                {DURATION_OPTIONS.map((option) => (
                  <button
                    key={option.days}
                    type="button"
                    onClick={() => setDuration(option.days)}
                    className={`rounded-lg border py-2 px-2 text-xs font-medium transition-colors ${
                      duration === option.days
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-secondary text-secondary-foreground hover:border-primary/50 hover:bg-accent"
                    }`}
                    disabled={isLoading}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
                {error.message}
              </div>
            )}

            {/* Step Message */}
            {isLoading && getStepMessage() && (
              <div className="flex items-center gap-3 rounded-lg border border-primary/50 bg-primary/10 p-3 text-sm text-primary">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
                {getStepMessage()}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={!price || isLoading}
              className="w-full rounded-lg bg-primary py-3 px-4 font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading ? "Processing..." : "Make Offer"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
