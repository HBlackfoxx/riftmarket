"use client";

/**
 * Buy Modal
 *
 * Confirmation modal for purchasing an NFT.
 */

import { useBuy } from "@/hooks/use-buy";
import { formatPriceWithSymbol, truncateAddress } from "@/lib/format";
import { isNativeToken } from "@/lib/contracts";
import type { Listing } from "@/lib/api";

interface BuyModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: Listing;
  tokenName?: string;
  tokenImage?: string;
}

export function BuyModal({
  isOpen,
  onClose,
  listing,
  tokenName,
  tokenImage,
}: BuyModalProps) {
  const { buy, step, txHash, isLoading, error } = useBuy({
    onSuccess: (hash) => {
      // Keep modal open to show success state
    },
  });

  const handleBuy = async () => {
    try {
      await buy({ listing });
    } catch (err) {
      console.error("Failed to buy:", err);
    }
  };

  if (!isOpen) return null;

  const price = BigInt(listing.price);
  const platformFee = price * BigInt(25) / BigInt(1000); // 2.5%
  const total = price;
  const isEth = isNativeToken(listing.paymentToken as `0x${string}`);

  const getStepMessage = () => {
    switch (step) {
      case "approving":
        return "Approving payment token...";
      case "buying":
        return "Confirm transaction in your wallet...";
      case "confirming":
        return "Waiting for confirmation...";
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={txHash ? undefined : onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-md rounded-lg bg-card border border-border shadow-lg p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-foreground">
            {txHash ? "Purchase Complete!" : "Complete Purchase"}
          </h2>
          {!isLoading && (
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
          )}
        </div>

        {/* Success State */}
        {txHash ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-chart-1/10 flex items-center justify-center">
              <svg
                className="w-8 h-8 text-chart-1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <p className="text-foreground font-medium mb-2">
              You now own this NFT!
            </p>
            <p className="text-sm text-muted-foreground mb-4">
              Transaction hash: {truncateAddress(txHash, 10, 8)}
            </p>
            <button
              onClick={onClose}
              className="w-full py-3 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
            >
              Done
            </button>
          </div>
        ) : (
          <>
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
                    {tokenName || `#${listing.tokenId}`}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Token ID: {listing.tokenId}
                  </p>
                </div>
              </div>
            )}

            {/* Price Breakdown */}
            <div className="p-4 rounded-md bg-muted space-y-3 mb-6">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Item Price</span>
                <span className="text-foreground">
                  {formatPriceWithSymbol(price.toString(), isEth ? "ETH" : "WETH")}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Platform Fee (2.5%)</span>
                <span className="text-foreground">
                  Included
                </span>
              </div>
              <div className="border-t border-border pt-3">
                <div className="flex justify-between">
                  <span className="text-foreground font-medium">Total</span>
                  <span className="text-primary font-bold text-lg">
                    {formatPriceWithSymbol(total.toString(), isEth ? "ETH" : "WETH")}
                  </span>
                </div>
              </div>
            </div>

            {/* Seller Info */}
            <div className="flex justify-between text-sm mb-6">
              <span className="text-muted-foreground">Seller</span>
              <span className="text-foreground font-mono">
                {truncateAddress(listing.makerAddress)}
              </span>
            </div>

            {/* Error */}
            {error && (
              <div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm mb-4">
                {error.message}
              </div>
            )}

            {/* Step Message */}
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

            {/* Buy Button */}
            <button
              onClick={handleBuy}
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? "Processing..." : `Buy for ${formatPriceWithSymbol(total.toString(), isEth ? "ETH" : "WETH")}`}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
