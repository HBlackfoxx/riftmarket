"use client";

/**
 * NFT Detail Page
 *
 * Displays NFT details with listing, offers, and trading actions.
 */

import { useState } from "react";
import { useParams } from "next/navigation";
import { useAccount, useChainId } from "wagmi";
import { useTokenListing } from "@/hooks/use-listings";
import { useTokenOffers, useHighestOffer } from "@/hooks/use-offers";
import { ListingCard, CreateListingModal } from "@/components/listing";
import { BuyButton } from "@/components/buy";
import { MakeOfferModal, OfferList } from "@/components/offer";
import { formatPriceWithSymbol, truncateAddress } from "@/lib/format";

export default function NFTDetailPage() {
  const params = useParams();
  const address = params.address as string;
  const tokenId = params.tokenId as string;

  const { address: userAddress } = useAccount();
  const chainId = useChainId();

  const [showListingModal, setShowListingModal] = useState(false);
  const [showOfferModal, setShowOfferModal] = useState(false);
  const [activeTab, setActiveTab] = useState<"offers" | "activity">("offers");

  // Fetch data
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

  // Mock data for now (would come from API/indexer)
  const tokenData = {
    name: `NFT #${tokenId}`,
    image: "/placeholder-nft.png",
    collection: "Collection Name",
    owner: "0x1234...5678",
    description: "This is a placeholder NFT description.",
  };

  const isOwner = userAddress?.toLowerCase() === tokenData.owner?.toLowerCase();
  const isListed = !!listing && listing.status === "active";

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Image */}
          <div>
            <div className="aspect-square rounded-lg bg-muted overflow-hidden border border-border">
              <img
                src={tokenData.image}
                alt={tokenData.name}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Description */}
            <div className="mt-6 p-4 rounded-lg bg-card border border-border">
              <h3 className="font-semibold text-foreground mb-2">Description</h3>
              <p className="text-muted-foreground text-sm">
                {tokenData.description}
              </p>
            </div>
          </div>

          {/* Right Column - Details */}
          <div className="space-y-6">
            {/* Header */}
            <div>
              <p className="text-sm text-muted-foreground mb-1">
                {tokenData.collection}
              </p>
              <h1 className="text-3xl font-bold text-foreground">
                {tokenData.name}
              </h1>
              <p className="text-sm text-muted-foreground mt-2">
                Owned by{" "}
                <span className="text-primary font-mono">
                  {truncateAddress(tokenData.owner)}
                </span>
              </p>
            </div>

            {/* Price / Listing Section */}
            <div className="p-6 rounded-lg bg-card border border-border">
              {listingLoading ? (
                <div className="h-24 flex items-center justify-center">
                  <div className="animate-pulse text-muted-foreground">
                    Loading...
                  </div>
                </div>
              ) : isListed && listing ? (
                <>
                  <p className="text-sm text-muted-foreground mb-1">
                    Current Price
                  </p>
                  <p className="text-3xl font-bold text-primary mb-4">
                    {formatPriceWithSymbol(listing.price)}
                  </p>
                  <div className="flex gap-3">
                    {!isOwner && (
                      <>
                        <BuyButton listing={listing} className="flex-1" />
                        <button
                          onClick={() => setShowOfferModal(true)}
                          className="flex-1 py-3 px-4 rounded-md border border-border text-foreground font-medium hover:bg-accent transition-colors"
                        >
                          Make Offer
                        </button>
                      </>
                    )}
                    {isOwner && (
                      <button
                        className="flex-1 py-3 px-4 rounded-md border border-border text-foreground font-medium hover:bg-accent transition-colors"
                      >
                        Cancel Listing
                      </button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground mb-2">
                    Not listed
                  </p>
                  {highestOffer && (
                    <p className="text-lg text-foreground mb-4">
                      Best Offer:{" "}
                      <span className="text-primary font-bold">
                        {formatPriceWithSymbol(highestOffer.price, "WETH")}
                      </span>
                    </p>
                  )}
                  <div className="flex gap-3">
                    {isOwner && (
                      <button
                        onClick={() => setShowListingModal(true)}
                        className="flex-1 py-3 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                      >
                        List for Sale
                      </button>
                    )}
                    {!isOwner && (
                      <button
                        onClick={() => setShowOfferModal(true)}
                        className="flex-1 py-3 px-4 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors"
                      >
                        Make Offer
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Tabs */}
            <div className="border-b border-border">
              <div className="flex gap-6">
                <button
                  onClick={() => setActiveTab("offers")}
                  className={`pb-3 text-sm font-medium transition-colors ${
                    activeTab === "offers"
                      ? "text-primary border-b-2 border-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Offers
                </button>
                <button
                  onClick={() => setActiveTab("activity")}
                  className={`pb-3 text-sm font-medium transition-colors ${
                    activeTab === "activity"
                      ? "text-primary border-b-2 border-primary"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Activity
                </button>
              </div>
            </div>

            {/* Tab Content */}
            <div>
              {activeTab === "offers" && (
                <div>
                  {offersLoading ? (
                    <div className="h-32 flex items-center justify-center">
                      <div className="animate-pulse text-muted-foreground">
                        Loading offers...
                      </div>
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
                <div className="p-6 rounded-lg bg-muted/50 border border-border text-center">
                  <p className="text-muted-foreground">
                    Activity history coming soon
                  </p>
                </div>
              )}
            </div>

            {/* Token Details */}
            <div className="p-4 rounded-lg bg-card border border-border">
              <h3 className="font-semibold text-foreground mb-3">Details</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Contract Address</span>
                  <span className="text-foreground font-mono">
                    {truncateAddress(address)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Token ID</span>
                  <span className="text-foreground">{tokenId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Token Standard</span>
                  <span className="text-foreground">ERC-721</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Chain</span>
                  <span className="text-foreground">Ethereum</span>
                </div>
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
    </div>
  );
}
