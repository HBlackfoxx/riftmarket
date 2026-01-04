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
  const platformFee = (price * BigInt(25)) / BigInt(1000); // 2.5%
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={txHash ? undefined : onClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold text-card-foreground">
            {txHash ? "Purchase Complete!" : "Complete Purchase"}
          </h2>
          {!isLoading && (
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
          )}
        </div>

        <div className="p-6">
          {/* Success State */}
          {txHash ? (
            <div className="text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-chart-1/10">
                <svg
                  className="h-8 w-8 text-chart-1"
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
              <p className="mb-2 font-medium text-card-foreground">
                You now own this NFT!
              </p>
              <p className="mb-6 text-sm text-muted-foreground">
                Transaction:{" "}
                <a
                  href={`https://etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-primary hover:underline"
                >
                  {truncateAddress(txHash, 10, 8)}
                </a>
              </p>
              <button
                onClick={onClose}
                className="w-full rounded-lg bg-primary py-3 px-4 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Done
              </button>
            </div>
          ) : (
            <>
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
                      {tokenName || `#${listing.tokenId}`}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Token ID: {listing.tokenId}
                    </p>
                  </div>
                </div>
              )}

              {/* Price Breakdown */}
              <div className="mb-6 rounded-lg border border-border bg-muted/50 p-4">
                <div className="space-y-3 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Item Price</span>
                    <span className="text-card-foreground">
                      {formatPriceWithSymbol(price.toString(), isEth ? "ETH" : "WETH")}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Platform Fee (2.5%)</span>
                    <span className="text-card-foreground">Included</span>
                  </div>
                  <div className="border-t border-border pt-3">
                    <div className="flex justify-between">
                      <span className="font-medium text-card-foreground">Total</span>
                      <span className="text-lg font-bold text-primary">
                        {formatPriceWithSymbol(total.toString(), isEth ? "ETH" : "WETH")}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Seller Info */}
              <div className="mb-6 flex justify-between text-sm">
                <span className="text-muted-foreground">Seller</span>
                <a
                  href={`/${listing.makerAddress}`}
                  className="font-mono text-primary hover:underline"
                >
                  {truncateAddress(listing.makerAddress)}
                </a>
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

              {/* Buy Button */}
              <button
                onClick={handleBuy}
                disabled={isLoading}
                className="w-full rounded-lg bg-primary py-3 px-4 font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading
                  ? "Processing..."
                  : `Buy for ${formatPriceWithSymbol(total.toString(), isEth ? "ETH" : "WETH")}`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
