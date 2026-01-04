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
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-md rounded-lg bg-card border border-border shadow-lg p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-foreground">Make Offer</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="24"
              height="24"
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

        {/* Token Preview */}
        {(tokenImage || tokenName) && (
          <div className="flex items-center gap-4 mb-6 p-4 rounded-md bg-muted">
            {tokenImage && (
              <img
                src={tokenImage}
                alt={tokenName || "NFT"}
                className="w-16 h-16 rounded-md object-cover"
              />
            )}
            <div>
              <p className="font-medium text-foreground">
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
          <div className="mb-4 p-3 rounded-md bg-muted/50 border border-border">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Floor Price</span>
              <span className="text-foreground">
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
              className="block text-sm font-medium text-foreground mb-2"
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
                className="w-full px-4 py-3 pr-20 rounded-md bg-input border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                disabled={isLoading}
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground">
                WETH
              </span>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Offers are made in WETH (Wrapped ETH)
            </p>
          </div>

          {/* Duration Selection */}
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">
              Offer Expires In
            </label>
            <div className="grid grid-cols-5 gap-2">
              {DURATION_OPTIONS.map((option) => (
                <button
                  key={option.days}
                  type="button"
                  onClick={() => setDuration(option.days)}
                  className={`py-2 px-3 text-sm rounded-md border transition-colors ${
                    duration === option.days
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-secondary text-secondary-foreground border-border hover:border-primary"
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
            <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm">
              {error.message}
            </div>
          )}

          {/* Step Message */}
          {isLoading && getStepMessage() && (
            <div className="p-3 rounded-md bg-primary/10 text-primary text-sm flex items-center gap-2">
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

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!price || isLoading}
            className="w-full py-3 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? "Processing..." : "Make Offer"}
          </button>
        </form>
      </div>
    </div>
  );
}
