"use client";

/**
 * Bridge Modal
 *
 * Modal for bridging NFTs to other chains using LayerZero.
 */

import { useState, useEffect } from "react";
import { useAccount, useChainId } from "wagmi";
import { useBridgeNFT, useEstimateBridgeFee, useBridgeDestinations } from "@/hooks/use-bridge";
import { formatPriceWithSymbol, truncateAddress, truncateTxHash } from "@/lib/format";
import { getChainConfig } from "@/../../config/chains";
import { ChainSelector, ChainBadge } from "./chain-selector";

interface BridgeModalProps {
  isOpen: boolean;
  onClose: () => void;
  collectionAddress: `0x${string}`;
  tokenId: string;
  tokenName?: string;
  tokenImage?: string;
}

export function BridgeModal({
  isOpen,
  onClose,
  collectionAddress,
  tokenId,
  tokenName,
  tokenImage,
}: BridgeModalProps) {
  const { address } = useAccount();
  const chainId = useChainId();
  const [destChainId, setDestChainId] = useState<number | null>(null);
  const [receiver, setReceiver] = useState<string>("");
  const [useCustomReceiver, setUseCustomReceiver] = useState(false);

  // Get supported destinations
  const { data: destinations, isLoading: loadingDestinations } = useBridgeDestinations({
    chainId,
    collectionAddress,
    enabled: isOpen,
  });

  // Get fee estimate
  const { data: feeEstimate, isLoading: loadingFee } = useEstimateBridgeFee({
    sourceChainId: chainId,
    destChainId: destChainId ?? 0,
    collectionAddress,
    tokenId,
    enabled: isOpen && !!destChainId,
  });

  // Bridge hook
  const { bridgeNFT, step, transferId, isLoading, error, txHash, reset } = useBridgeNFT({
    onSuccess: () => {
      // Stay on modal to show success state
    },
  });

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setDestChainId(null);
      setReceiver("");
      setUseCustomReceiver(false);
      reset();
    }
  }, [isOpen, reset]);

  // Set default receiver to connected address
  useEffect(() => {
    if (address && !useCustomReceiver) {
      setReceiver(address);
    }
  }, [address, useCustomReceiver]);

  const handleBridge = async () => {
    if (!destChainId || !address) return;

    try {
      await bridgeNFT({
        collection: collectionAddress,
        tokenId: BigInt(tokenId),
        destChainId,
        receiver: (useCustomReceiver && receiver ? receiver : address) as `0x${string}`,
      });
    } catch (err) {
      console.error("Bridge failed:", err);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      onClose();
    }
  };

  if (!isOpen) return null;

  const sourceChainConfig = getChainConfig(chainId);
  const destChainConfig = destChainId ? getChainConfig(destChainId) : null;

  const getStepMessage = () => {
    switch (step) {
      case "approving":
        return "Approving NFT for bridge...";
      case "estimating":
        return "Estimating gas fees...";
      case "bridging":
        return "Confirm transaction in your wallet...";
      case "confirming":
        return "Waiting for confirmation...";
      case "tracking":
        return "Creating transfer record...";
      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-background/80 backdrop-blur-sm"
        onClick={transferId ? undefined : handleClose}
      />

      {/* Modal */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="text-lg font-semibold text-card-foreground">
            {transferId ? "Bridge Initiated!" : "Bridge NFT"}
          </h2>
          {!isLoading && (
            <button
              onClick={handleClose}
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
          {transferId ? (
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
                Bridge transfer initiated!
              </p>
              <p className="mb-4 text-sm text-muted-foreground">
                Your NFT is being bridged to {destChainConfig?.chain.name}. This may take several
                minutes to complete.
              </p>
              {txHash && (
                <p className="mb-6 text-sm text-muted-foreground">
                  Transaction:{" "}
                  <a
                    href={`${sourceChainConfig?.blockExplorer}/tx/${txHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-primary hover:underline"
                  >
                    {truncateTxHash(txHash)}
                  </a>
                </p>
              )}
              <div className="flex gap-3">
                <a
                  href={`/bridge?transferId=${transferId}`}
                  className="flex-1 rounded-lg border border-border bg-muted py-3 px-4 font-medium text-card-foreground transition-colors hover:bg-muted/80"
                >
                  Track Status
                </a>
                <button
                  onClick={handleClose}
                  className="flex-1 rounded-lg bg-primary py-3 px-4 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Done
                </button>
              </div>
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
                      {tokenName || `#${tokenId}`}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Token ID: {tokenId}
                    </p>
                  </div>
                </div>
              )}

              {/* Chain Selection */}
              <div className="mb-6 space-y-4">
                {/* Source Chain */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-card-foreground">
                    From
                  </label>
                  <div className="rounded-lg border border-border bg-muted/30 px-4 py-3">
                    <ChainBadge chainId={chainId} />
                  </div>
                </div>

                {/* Arrow */}
                <div className="flex justify-center">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-muted">
                    <svg
                      className="h-4 w-4 text-muted-foreground"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <polyline points="19 12 12 19 5 12" />
                    </svg>
                  </div>
                </div>

                {/* Destination Chain */}
                <div>
                  <label className="mb-2 block text-sm font-medium text-card-foreground">
                    To
                  </label>
                  <ChainSelector
                    selectedChainId={destChainId}
                    onSelect={setDestChainId}
                    currentChainId={chainId}
                    supportedDestinations={destinations}
                    disabled={isLoading}
                  />
                </div>
              </div>

              {/* Receiver Address */}
              <div className="mb-6">
                <div className="mb-2 flex items-center justify-between">
                  <label className="text-sm font-medium text-card-foreground">Receiver</label>
                  <button
                    onClick={() => setUseCustomReceiver(!useCustomReceiver)}
                    className="text-xs text-primary hover:underline"
                  >
                    {useCustomReceiver ? "Use my address" : "Send to different address"}
                  </button>
                </div>
                {useCustomReceiver ? (
                  <input
                    type="text"
                    value={receiver}
                    onChange={(e) => setReceiver(e.target.value)}
                    placeholder="0x..."
                    className="w-full rounded-lg border border-border bg-muted/50 px-4 py-3 font-mono text-sm text-card-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                    disabled={isLoading}
                  />
                ) : (
                  <div className="rounded-lg border border-border bg-muted/30 px-4 py-3 font-mono text-sm text-muted-foreground">
                    {address ? truncateAddress(address, 10, 8) : "Connect wallet"}
                  </div>
                )}
              </div>

              {/* Fee Estimate */}
              {destChainId && (
                <div className="mb-6 rounded-lg border border-border bg-muted/50 p-4">
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Bridge Fee</span>
                      <span className="text-card-foreground">
                        {loadingFee ? (
                          <span className="animate-pulse">Estimating...</span>
                        ) : feeEstimate ? (
                          formatPriceWithSymbol(feeEstimate.nativeFee, "ETH")
                        ) : (
                          "~0.001 ETH"
                        )}
                      </span>
                    </div>
                    {feeEstimate?.usdFee && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">USD Value</span>
                        <span className="text-card-foreground">~${feeEstimate.usdFee}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Estimated Time</span>
                      <span className="text-card-foreground">~2-5 minutes</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Warning */}
              <div className="mb-6 rounded-lg border border-amber-500/50 bg-amber-500/10 p-3 text-sm text-amber-500">
                <p className="font-medium">Important</p>
                <p className="mt-1 text-amber-500/80">
                  Your NFT will be locked on {sourceChainConfig?.chain.name} and a wrapped version
                  will be minted on {destChainConfig?.chain.name || "the destination chain"}. You
                  can bridge it back at any time.
                </p>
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

              {/* Bridge Button */}
              <button
                onClick={handleBridge}
                disabled={isLoading || !destChainId || !address}
                className="w-full rounded-lg bg-primary py-3 px-4 font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading
                  ? "Processing..."
                  : !destChainId
                    ? "Select destination chain"
                    : `Bridge to ${destChainConfig?.chain.name}`}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
