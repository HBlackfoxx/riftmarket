"use client";

/**
 * Transfer Status
 *
 * Component for displaying the status of a bridge transfer.
 */

import { useTransferStatus, useTransfer } from "@/hooks/use-bridge";
import { truncateTxHash, formatRelativeTime } from "@/lib/format";
import { getChainConfig } from "@/../../config/chains";
import { ChainBadge } from "./chain-selector";

interface TransferStatusProps {
  transferId: string;
  compact?: boolean;
}

const statusConfig = {
  PENDING: {
    label: "Pending",
    color: "text-muted-foreground",
    bgColor: "bg-muted-foreground/10",
    step: 0,
  },
  INFLIGHT: {
    label: "In Flight",
    color: "text-blue-500",
    bgColor: "bg-blue-500/10",
    step: 1,
  },
  CONFIRMING: {
    label: "Confirming",
    color: "text-amber-500",
    bgColor: "bg-amber-500/10",
    step: 2,
  },
  DELIVERED: {
    label: "Delivered",
    color: "text-chart-1",
    bgColor: "bg-chart-1/10",
    step: 3,
  },
  FAILED: {
    label: "Failed",
    color: "text-destructive",
    bgColor: "bg-destructive/10",
    step: -1,
  },
};

export function TransferStatus({ transferId, compact = false }: TransferStatusProps) {
  const { data: transfer, isLoading: loadingTransfer } = useTransfer(transferId);
  const { data: status, isLoading: loadingStatus } = useTransferStatus({
    transferId,
    enabled: !!transfer && transfer.status !== "completed" && transfer.status !== "failed",
  });

  if (loadingTransfer) {
    return (
      <div className="animate-pulse rounded-lg border border-border bg-card p-4">
        <div className="h-4 w-24 rounded bg-muted" />
        <div className="mt-2 h-3 w-32 rounded bg-muted" />
      </div>
    );
  }

  if (!transfer) {
    return (
      <div className="rounded-lg border border-border bg-card p-4 text-center text-sm text-muted-foreground">
        Transfer not found
      </div>
    );
  }

  const sourceChainConfig = getChainConfig(transfer.sourceChainId);
  const destChainConfig = getChainConfig(transfer.destChainId);

  // Determine current status
  const currentStatus = status?.status || "PENDING";
  const statusInfo = statusConfig[currentStatus as keyof typeof statusConfig] || statusConfig.PENDING;

  if (compact) {
    return (
      <div className="flex items-center gap-2">
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color}`}>
          {statusInfo.label}
        </span>
        <span className="text-xs text-muted-foreground">
          {transfer.createdAt && formatRelativeTime(new Date(transfer.createdAt))}
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-border bg-card">
      {/* Header */}
      <div className="border-b border-border px-4 py-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium text-card-foreground">Bridge Transfer</h3>
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color}`}>
            {statusInfo.label}
          </span>
        </div>
      </div>

      {/* Progress Steps */}
      <div className="border-b border-border px-4 py-4">
        <div className="flex items-center justify-between">
          {[
            { label: "Initiated", step: 0 },
            { label: "Sent", step: 1 },
            { label: "Confirming", step: 2 },
            { label: "Delivered", step: 3 },
          ].map((s, i) => (
            <div key={s.step} className="flex flex-1 items-center">
              <div className="flex flex-col items-center">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-medium ${
                    statusInfo.step >= s.step
                      ? "bg-primary text-primary-foreground"
                      : statusInfo.step === -1 && s.step === 0
                        ? "bg-destructive text-destructive-foreground"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {statusInfo.step >= s.step ? (
                    <svg
                      className="h-4 w-4"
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
                  ) : statusInfo.step === -1 && s.step === 0 ? (
                    <svg
                      className="h-4 w-4"
                      xmlns="http://www.w3.org/2000/svg"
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
                  ) : (
                    s.step + 1
                  )}
                </div>
                <span className="mt-1 text-xs text-muted-foreground">{s.label}</span>
              </div>
              {i < 3 && (
                <div
                  className={`mx-2 h-0.5 flex-1 ${
                    statusInfo.step > s.step ? "bg-primary" : "bg-muted"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Details */}
      <div className="p-4">
        <div className="space-y-4">
          {/* Chains */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Route</span>
            <div className="flex items-center gap-2">
              <ChainBadge chainId={transfer.sourceChainId} />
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
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
              <ChainBadge chainId={transfer.destChainId} />
            </div>
          </div>

          {/* Token */}
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Token ID</span>
            <span className="font-mono text-sm text-card-foreground">{transfer.tokenId}</span>
          </div>

          {/* Source TX */}
          {transfer.sourceTxHash && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Source TX</span>
              <a
                href={`${sourceChainConfig?.blockExplorer}/tx/${transfer.sourceTxHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-sm text-primary hover:underline"
              >
                {truncateTxHash(transfer.sourceTxHash)}
              </a>
            </div>
          )}

          {/* Dest TX */}
          {transfer.destTxHash && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Destination TX</span>
              <a
                href={`${destChainConfig?.blockExplorer}/tx/${transfer.destTxHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-sm text-primary hover:underline"
              >
                {truncateTxHash(transfer.destTxHash)}
              </a>
            </div>
          )}

          {/* Error Message */}
          {transfer.status === "failed" && transfer.errorMessage && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              {transfer.errorMessage}
            </div>
          )}

          {/* Time */}
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Initiated</span>
            <span>
              {transfer.createdAt && formatRelativeTime(new Date(transfer.createdAt))}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// Transfer history list item
interface TransferHistoryItemProps {
  transfer: {
    id: string;
    sourceChainId: number;
    destChainId: number;
    collectionAddress: string;
    tokenId: string;
    status: string;
    sourceTxHash: string | null;
    createdAt: string;
  };
}

export function TransferHistoryItem({ transfer }: TransferHistoryItemProps) {
  const sourceChainConfig = getChainConfig(transfer.sourceChainId);
  const destChainConfig = getChainConfig(transfer.destChainId);

  const statusInfo = (() => {
    switch (transfer.status) {
      case "pending":
        return { label: "Pending", color: "text-muted-foreground", bgColor: "bg-muted-foreground/10" };
      case "sent":
        return { label: "Sent", color: "text-blue-500", bgColor: "bg-blue-500/10" };
      case "delivered":
      case "completed":
        return { label: "Completed", color: "text-chart-1", bgColor: "bg-chart-1/10" };
      case "failed":
        return { label: "Failed", color: "text-destructive", bgColor: "bg-destructive/10" };
      default:
        return { label: transfer.status, color: "text-muted-foreground", bgColor: "bg-muted-foreground/10" };
    }
  })();

  return (
    <a
      href={`/bridge?transferId=${transfer.id}`}
      className="block rounded-lg border border-border bg-card p-4 transition-colors hover:bg-muted/50"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <ChainBadge chainId={transfer.sourceChainId} />
            <svg
              className="h-3 w-3 text-muted-foreground"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
            <ChainBadge chainId={transfer.destChainId} />
          </div>
        </div>
        <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color}`}>
          {statusInfo.label}
        </span>
      </div>
      <div className="mt-3 flex items-center justify-between text-sm">
        <span className="font-mono text-muted-foreground">
          Token #{transfer.tokenId}
        </span>
        <span className="text-xs text-muted-foreground">
          {formatRelativeTime(new Date(transfer.createdAt))}
        </span>
      </div>
    </a>
  );
}
