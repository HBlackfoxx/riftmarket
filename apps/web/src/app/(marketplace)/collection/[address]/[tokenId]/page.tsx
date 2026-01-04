"use client";

/**
 * NFT Detail Page
 *
 * Displays NFT details with listing, offers, and trading actions.
 */

import { useState } from "react";
import { useParams } from "next/navigation";
import { useAccount, useChainId } from "wagmi";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useTokenListing } from "@/hooks/use-listings";
import { useTokenOffers, useHighestOffer } from "@/hooks/use-offers";
import { useToken } from "@/hooks/use-token";
import { useCollection } from "@/hooks/use-collection";
import { useTokenEvents } from "@/hooks/use-websocket";
import { CreateListingModal } from "@/components/listing";
import { BuyButton } from "@/components/buy";
import { MakeOfferModal, OfferList } from "@/components/offer";
import { BridgeModal } from "@/components/bridge";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { formatPriceWithSymbol, truncateAddress } from "@/lib/format";
import { isFeatureEnabled } from "@/../../config/features";

export default function NFTDetailPage() {
  const params = useParams();
  const address = params.address as string;
  const tokenId = params.tokenId as string;

  const { address: userAddress } = useAccount();
  const chainId = useChainId();

  const [showListingModal, setShowListingModal] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [showBridgeModal, setShowBridgeModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"offers" | "activity">("offers");

  const bridgingEnabled = isFeatureEnabled("bridging");

  // Fetch data
  const { data: token, isLoading: tokenLoading } = useToken(chainId, address, tokenId);
  const { data: collection } = useCollection(chainId, address);
  const { data: listing, isLoading: listingLoading } = useTokenListing(
    chainId,
    address,
    tokenId
  );
  const { data: offersData, isLoading: offersLoading } = useTokenOffers(
    chainId,
    address,
    tokenId
  );
  const { data: highestOffer } = useHighestOffer(chainId, address, tokenId);

  // Real-time updates via WebSocket
  useTokenEvents(chainId, address, tokenId);

  // Token data from API or fallback to basic info
  const tokenData = {
    name: token?.name || `NFT #${tokenId}`,
    image: token?.imageUrl || "/placeholder-nft.png",
    collection: token?.collectionAddress ? truncateAddress(token.collectionAddress) : "Collection",
    owner: token?.ownerAddress || "",
    description: token?.description || "No description available.",
  };

  const isOwner = userAddress?.toLowerCase() === tokenData.owner?.toLowerCase();
  const isListed = !!listing && listing.status === "active";

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <a href="/" className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-lg bg-primary" />
              <span className="text-xl font-bold text-foreground">Riftmarket</span>
            </a>
          </div>
          <nav className="hidden items-center gap-6 md:flex">
            <a
              href="/explore"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Explore
            </a>
            <a
              href="/collections"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Collections
            </a>
            {bridgingEnabled && (
              <a
                href="/bridge"
                className="text-muted-foreground transition-colors hover:text-foreground"
              >
                Bridge
              </a>
            )}
            <a
              href="/my-nfts"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              My NFTs
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <ConnectButton />
          </div>
        </div>
      </header>

      {/* Unverified Collection Warning */}
      {collection && !collection.isVerified && (
        <div className="border-b border-yellow-500/30 bg-yellow-500/10">
          <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
            <svg
              className="h-5 w-5 flex-shrink-0 text-yellow-600 dark:text-yellow-500"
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
            <div className="flex-1">
              <p className="text-sm font-medium text-yellow-800 dark:text-yellow-200">
                Unverified Collection
              </p>
              <p className="text-xs text-yellow-700 dark:text-yellow-300">
                This collection has not been verified. Verify the contract address before trading.
              </p>
            </div>
            <a
              href={`https://etherscan.io/address/${address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-shrink-0 rounded-lg border border-yellow-500/30 bg-yellow-500/20 px-3 py-1.5 text-xs font-medium text-yellow-800 transition-colors hover:bg-yellow-500/30 dark:text-yellow-200"
            >
              View Contract
            </a>
          </div>
        </div>
      )}

      {/* Breadcrumb */}
      <div className="border-b border-border bg-muted/30">
        <div className="mx-auto max-w-7xl px-4 py-3">
          <nav className="flex items-center gap-2 text-sm">
            <a href="/" className="text-muted-foreground hover:text-foreground">
              Home
            </a>
            <span className="text-muted-foreground">/</span>
            <a href="/collections" className="text-muted-foreground hover:text-foreground">
              Collections
            </a>
            <span className="text-muted-foreground">/</span>
            <span className="text-foreground">{tokenData.collection}</span>
          </nav>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Left Column - Image */}
          <div className="space-y-6">
            {/* NFT Image */}
            <div className="overflow-hidden rounded-xl border border-border bg-card shadow-lg">
              <div className="aspect-square bg-muted">
                <img
                  src={tokenData.image}
                  alt={tokenData.name}
                  className="h-full w-full object-cover"
                />
              </div>
            </div>

            {/* Description Card */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <h3 className="mb-3 flex items-center gap-2 font-semibold text-card-foreground">
                <svg
                  className="h-5 w-5 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 6h16M4 12h16M4 18h7"
                  />
                </svg>
                Description
              </h3>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {tokenData.description}
              </p>
            </div>

            {/* Details Card */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
              <h3 className="mb-4 flex items-center gap-2 font-semibold text-card-foreground">
                <svg
                  className="h-5 w-5 text-muted-foreground"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                Details
              </h3>
              <div className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Contract Address</span>
                  <a
                    href={`https://etherscan.io/address/${address}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-primary hover:underline"
                  >
                    {truncateAddress(address)}
                  </a>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Token ID</span>
                  <span className="font-mono text-foreground">{tokenId}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Token Standard</span>
                  <span className="rounded-md bg-secondary px-2 py-0.5 text-secondary-foreground">
                    ERC-721
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Chain</span>
                  <span className="flex items-center gap-1.5 text-foreground">
                    <span className="h-2 w-2 rounded-full bg-primary" />
                    Ethereum
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Details & Actions */}
          <div className="space-y-6">
            {/* Header Info */}
            <div>
              <a
                href={`/collection/${address}`}
                className="mb-1 inline-flex items-center gap-1 text-sm text-primary hover:underline"
              >
                {tokenData.collection}
                <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </a>
              <h1 className="text-3xl font-bold text-foreground">{tokenData.name}</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                Owned by{" "}
                <a href={`/${tokenData.owner}`} className="font-mono text-primary hover:underline">
                  {truncateAddress(tokenData.owner)}
                </a>
              </p>
            </div>

            {/* Price / Listing Card */}
            <div className="rounded-xl border border-border bg-card p-6 shadow-lg">
              {listingLoading ? (
                <div className="flex h-32 items-center justify-center">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
                </div>
              ) : isListed && listing ? (
                <>
                  <p className="mb-1 text-sm text-muted-foreground">Current Price</p>
                  <div className="mb-4 flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-foreground">
                      {formatPriceWithSymbol(listing.price)}
                    </span>
                  </div>
                  <div className="flex gap-3">
                    {!isOwner && (
                      <>
                        <BuyButton listing={listing} className="flex-1" />
                        <button
                          onClick={() => setShowOfferModal(true)}
                          className="flex-1 rounded-lg border border-border bg-secondary py-3 px-4 font-medium text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                        >
                          Make Offer
                        </button>
                      </>
                    )}
                    {isOwner && (
                      <>
                        <button className="flex-1 rounded-lg border border-destructive/50 bg-destructive/10 py-3 px-4 font-medium text-destructive transition-colors hover:bg-destructive/20">
                          Cancel Listing
                        </button>
                        {bridgingEnabled && (
                          <button
                            onClick={() => setShowBridgeModal(true)}
                            className="flex-1 rounded-lg border border-border bg-secondary py-3 px-4 font-medium text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                          >
                            Bridge
                          </button>
                        )}
                      </>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="mb-4">
                    <p className="mb-2 text-sm text-muted-foreground">Not listed for sale</p>
                    {highestOffer && (
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm text-muted-foreground">Best Offer:</span>
                        <span className="text-xl font-bold text-primary">
                          {formatPriceWithSymbol(highestOffer.price, "WETH")}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-3">
                    {isOwner ? (
                      <>
                        <button
                          onClick={() => setShowListingModal(true)}
                          className="flex-1 rounded-lg bg-primary py-3 px-4 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                        >
                          List for Sale
                        </button>
                        {bridgingEnabled && (
                          <button
                            onClick={() => setShowBridgeModal(true)}
                            className="flex-1 rounded-lg border border-border bg-secondary py-3 px-4 font-medium text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
                          >
                            Bridge
                          </button>
                        )}
                      </>
                    ) : (
                      <button
                        onClick={() => setShowOfferModal(true)}
                        className="flex-1 rounded-lg bg-primary py-3 px-4 font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                      >
                        Make Offer
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Tabs */}
            <div className="rounded-xl border border-border bg-card shadow-sm">
              <div className="border-b border-border">
                <div className="flex">
                  <button
                    onClick={() => setActiveTab("offers")}
                    className={`relative flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                      activeTab === "offers"
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Offers
                    {activeTab === "offers" && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                    )}
                  </button>
                  <button
                    onClick={() => setActiveTab("activity")}
                    className={`relative flex-1 px-4 py-3 text-sm font-medium transition-colors ${
                      activeTab === "activity"
                        ? "text-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Activity
                    {activeTab === "activity" && (
                      <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                    )}
                  </button>
                </div>
              </div>

              {/* Tab Content */}
              <div className="p-4">
                {activeTab === "offers" && (
                  <div>
                    {offersLoading ? (
                      <div className="flex h-32 items-center justify-center">
                        <div className="h-6 w-6 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
                      </div>
                    ) : (
                      <OfferList
                        offers={offersData?.offers || []}
                        isOwner={isOwner}
                        currentUserAddress={userAddress}
                      />
                    )}
                  </div>
                )}

                {activeTab === "activity" && (
                  <div className="flex h-32 items-center justify-center rounded-lg bg-muted/50">
                    <p className="text-sm text-muted-foreground">Activity history coming soon</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <CreateListingModal
        isOpen={showListingModal}
        onClose={() => setShowListingModal(false)}
        collection={address as `0x${string}`}
        tokenId={BigInt(tokenId)}
        tokenName={tokenData.name}
        tokenImage={tokenData.image}
      />

      <MakeOfferModal
        isOpen={showOfferModal}
        onClose={() => setShowOfferModal(false)}
        collection={address as `0x${string}`}
        tokenId={BigInt(tokenId)}
        tokenName={tokenData.name}
        tokenImage={tokenData.image}
      />

      {bridgingEnabled && (
        <BridgeModal
          isOpen={showBridgeModal}
          onClose={() => setShowBridgeModal(false)}
          collectionAddress={address as `0x${string}`}
          tokenId={tokenId}
          tokenName={tokenData.name}
          tokenImage={tokenData.image}
        />
      )}
    </div>
  );
}
