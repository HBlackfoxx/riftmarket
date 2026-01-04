"use client";

/**
 * Bridge Page
 *
 * Displays bridge transfer history and status tracking.
 */

import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAccount } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useUserTransfers } from "@/hooks/use-bridge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { TransferStatus, TransferHistoryItem } from "@/components/bridge/transfer-status";
import { isFeatureEnabled } from "@/../../config/features";

export default function BridgePage() {
  const searchParams = useSearchParams();
  const transferId = searchParams.get("transferId");
  const { address, isConnected } = useAccount();

  const bridgingEnabled = isFeatureEnabled("bridging");

  const {
    data: transfersData,
    isLoading,
    error,
  } = useUserTransfers({
    address,
    limit: 50,
    enabled: isConnected && bridgingEnabled,
  });

  const transfers = transfersData?.transfers ?? [];

  // Separate pending and completed transfers
  const pendingTransfers = transfers.filter(
    (t) => t.status === "pending" || t.status === "sent"
  );
  const completedTransfers = transfers.filter(
    (t) => t.status === "completed" || t.status === "delivered" || t.status === "failed"
  );

  if (!bridgingEnabled) {
    return (
      <div className="min-h-screen bg-background">
        <Header bridgingEnabled={bridgingEnabled} />
        <div className="mx-auto max-w-7xl px-4 py-16">
          <div className="flex flex-col items-center justify-center text-center">
            <div className="mb-4 text-6xl">🚧</div>
            <h2 className="text-2xl font-bold text-foreground">
              Cross-Chain Bridging Coming Soon
            </h2>
            <p className="mt-2 text-muted-foreground">
              This feature is currently under development.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Header bridgingEnabled={bridgingEnabled} />

      {/* Page Header */}
      <div className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-8">
          <h1 className="text-3xl font-bold text-foreground">Bridge</h1>
          <p className="mt-2 text-muted-foreground">
            {isConnected
              ? "Transfer your NFTs across chains using LayerZero"
              : "Connect your wallet to bridge NFTs"}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-4xl px-4 py-8">
        {!isConnected ? (
          <div className="flex h-64 flex-col items-center justify-center">
            <div className="mb-4 text-6xl">🔗</div>
            <p className="mb-4 text-lg font-medium text-foreground">
              Connect your wallet to view bridge transfers
            </p>
            <ConnectButton />
          </div>
        ) : transferId ? (
          // Single transfer view
          <div>
            <Link
              href="/bridge"
              className="mb-6 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
            >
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
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              Back to all transfers
            </Link>
            <TransferStatus transferId={transferId} />
          </div>
        ) : (
          <>
            {/* How It Works */}
            <div className="mb-8 rounded-xl border border-border bg-card p-6">
              <h2 className="mb-4 text-lg font-semibold text-card-foreground">
                How Bridging Works
              </h2>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    1
                  </div>
                  <div>
                    <p className="font-medium text-card-foreground">Lock NFT</p>
                    <p className="text-sm text-muted-foreground">
                      Your NFT is locked on the source chain
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    2
                  </div>
                  <div>
                    <p className="font-medium text-card-foreground">LayerZero Message</p>
                    <p className="text-sm text-muted-foreground">
                      Cross-chain message is sent securely
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    3
                  </div>
                  <div>
                    <p className="font-medium text-card-foreground">Receive Wrapped NFT</p>
                    <p className="text-sm text-muted-foreground">
                      Wrapped NFT is minted on destination
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Loading State */}
            {isLoading ? (
              <div className="flex h-64 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
              </div>
            ) : error ? (
              <div className="flex h-64 flex-col items-center justify-center">
                <div className="mb-4 text-6xl">⚠️</div>
                <p className="text-lg font-medium text-foreground">Failed to load transfers</p>
                <p className="text-muted-foreground">
                  {error instanceof Error ? error.message : "Please try again later"}
                </p>
              </div>
            ) : transfers.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30">
                <div className="mb-4 text-6xl">🌉</div>
                <p className="text-lg font-medium text-foreground">No bridge transfers yet</p>
                <p className="text-muted-foreground">
                  Bridge an NFT from any token detail page
                </p>
                <Link
                  href="/my-nfts"
                  className="mt-4 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  View My NFTs
                </Link>
              </div>
            ) : (
              <div className="space-y-8">
                {/* Pending Transfers */}
                {pendingTransfers.length > 0 && (
                  <div>
                    <h2 className="mb-4 text-lg font-semibold text-foreground">
                      Pending Transfers
                      <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-sm text-primary">
                        {pendingTransfers.length}
                      </span>
                    </h2>
                    <div className="space-y-3">
                      {pendingTransfers.map((transfer) => (
                        <TransferHistoryItem key={transfer.id} transfer={transfer} />
                      ))}
                    </div>
                  </div>
                )}

                {/* Completed Transfers */}
                {completedTransfers.length > 0 && (
                  <div>
                    <h2 className="mb-4 text-lg font-semibold text-foreground">
                      Completed Transfers
                    </h2>
                    <div className="space-y-3">
                      {completedTransfers.map((transfer) => (
                        <TransferHistoryItem key={transfer.id} transfer={transfer} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Header Component
function Header({ bridgingEnabled }: { bridgingEnabled: boolean }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary" />
            <span className="text-xl font-bold text-foreground">Riftmarket</span>
          </Link>
        </div>
        <nav className="hidden items-center gap-6 md:flex">
          <Link
            href="/explore"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Explore
          </Link>
          <Link
            href="/collections"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            Collections
          </Link>
          {bridgingEnabled && (
            <Link href="/bridge" className="font-medium text-foreground">
              Bridge
            </Link>
          )}
          <Link
            href="/my-nfts"
            className="text-muted-foreground transition-colors hover:text-foreground"
          >
            My NFTs
          </Link>
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          <ConnectButton />
        </div>
      </div>
    </header>
  );
}
