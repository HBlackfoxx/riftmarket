/**
 * Accept Offer Hook
 *
 * Hook for accepting NFT offers by fulfilling offer orders.
 */

import { useState, useCallback } from "react";
import { useAccount, useChainId, useWriteContract } from "wagmi";
import { readContract } from "@wagmi/core";
import { wagmiConfig } from "@/lib/wagmi";
import { useMutation } from "@tanstack/react-query";
import {
  marketplaceAbi,
  getMarketplaceAddress,
  erc721Abi,
  type Order,
  ZERO_ADDRESS,
  OrderType,
  TokenStandard,
} from "@/lib/contracts";
import { useInvalidateOffers } from "./use-offers";
import { useInvalidateListings } from "./use-listings";
import type { Offer } from "@/lib/api";

interface AcceptOfferParams {
  offer: Offer;
}

interface UseAcceptOfferOptions {
  onSuccess?: (txHash: string) => void;
  onError?: (error: Error) => void;
}

export function useAcceptOffer(options?: UseAcceptOfferOptions) {
  const { address } = useAccount();
  const chainId = useChainId();
  const { writeContractAsync } = useWriteContract();
  const { invalidateToken: invalidateOfferToken, invalidateAll: invalidateAllOffers } = useInvalidateOffers();
  const { invalidateToken: invalidateListingToken, invalidateAll: invalidateAllListings } = useInvalidateListings();

  const [step, setStep] = useState<"idle" | "approving" | "accepting" | "confirming">("idle");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const marketplaceAddress = getMarketplaceAddress(chainId);

  const mutation = useMutation({
    mutationFn: async ({ offer }: AcceptOfferParams) => {
      if (!address) throw new Error("Wallet not connected");
      if (!marketplaceAddress) throw new Error("Marketplace not deployed on this chain");
      if (!offer.tokenId) throw new Error("Collection offers are not yet supported");

      // Build order from offer data
      const order: Order = {
        maker: offer.makerAddress as `0x${string}`,
        taker: ZERO_ADDRESS,
        collection: offer.collectionAddress as `0x${string}`,
        tokenId: BigInt(offer.tokenId),
        amount: BigInt(1),
        paymentToken: offer.paymentToken as `0x${string}`,
        price: BigInt(offer.price),
        startTime: BigInt(new Date(offer.startTime).getTime() / 1000),
        endTime: BigInt(new Date(offer.endTime).getTime() / 1000),
        salt: BigInt(offer.salt),
        orderType: OrderType.OFFER,
        tokenStandard: TokenStandard.ERC721,
      };

      // Step 1: Check and approve NFT transfer if needed
      setStep("approving");

      const isApproved = await checkApproval(
        order.collection,
        order.tokenId,
        address,
        marketplaceAddress
      );

      if (!isApproved) {
        await writeContractAsync({
          address: order.collection,
          abi: erc721Abi,
          functionName: "setApprovalForAll",
          args: [marketplaceAddress, true],
        });
      }

      // Step 2: Execute offer acceptance
      setStep("accepting");

      const hash = await writeContractAsync({
        address: marketplaceAddress,
        abi: marketplaceAbi,
        functionName: "fulfillOrder",
        args: [
          {
            maker: order.maker,
            taker: order.taker,
            collection: order.collection,
            tokenId: order.tokenId,
            amount: order.amount,
            paymentToken: order.paymentToken,
            price: order.price,
            startTime: order.startTime,
            endTime: order.endTime,
            salt: order.salt,
            orderType: order.orderType,
            tokenStandard: order.tokenStandard,
          },
          offer.signature as `0x${string}`,
        ],
      });

      setTxHash(hash);
      setStep("confirming");

      // Invalidate queries
      invalidateOfferToken(
        offer.chainId,
        offer.collectionAddress,
        offer.tokenId!
      );
      invalidateListingToken(
        offer.chainId,
        offer.collectionAddress,
        offer.tokenId!
      );
      invalidateAllOffers();
      invalidateAllListings();

      return hash;
    },
    onSuccess: (hash) => {
      setStep("idle");
      options?.onSuccess?.(hash);
    },
    onError: (error) => {
      setStep("idle");
      options?.onError?.(error as Error);
    },
  });

  const acceptOffer = useCallback(
    (params: AcceptOfferParams) => mutation.mutateAsync(params),
    [mutation]
  );

  return {
    acceptOffer,
    step,
    txHash,
    isLoading: mutation.isPending,
    error: mutation.error,
  };
}

// Helper to check NFT approval
async function checkApproval(
  collection: `0x${string}`,
  tokenId: bigint,
  owner: `0x${string}`,
  operator: `0x${string}`
): Promise<boolean> {
  try {
    // First check if approved for all
    const isApprovedForAll = await readContract(wagmiConfig, {
      address: collection,
      abi: erc721Abi,
      functionName: "isApprovedForAll",
      args: [owner, operator],
    });

    if (isApprovedForAll) return true;

    // Then check single token approval
    const approved = await readContract(wagmiConfig, {
      address: collection,
      abi: erc721Abi,
      functionName: "getApproved",
      args: [tokenId],
    });

    return approved?.toLowerCase() === operator.toLowerCase();
  } catch (error) {
    console.error("Error checking approval:", error);
    return false;
  }
}
