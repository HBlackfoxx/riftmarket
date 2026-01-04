/**
 * Create Listing Hook
 *
 * Hook for creating NFT listings with EIP-712 signatures.
 */

import { useState, useCallback } from "react";
import { useAccount, useChainId, useSignTypedData, useWriteContract } from "wagmi";
import { readContract } from "@wagmi/core";
import { wagmiConfig } from "@/lib/wagmi";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  buildListingOrder,
  getEIP712Domain,
  getMarketplaceAddress,
  orderTypes,
  erc721Abi,
  ZERO_ADDRESS,
  type Order,
  TokenStandard,
} from "@/lib/contracts";
import { useInvalidateListings } from "./use-listings";

interface CreateListingParams {
  collection: `0x${string}`;
  tokenId: bigint;
  price: bigint;
  paymentToken?: `0x${string}`;
  durationDays?: number;
  taker?: `0x${string}`;
}

interface UseCreateListingOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useCreateListing(options?: UseCreateListingOptions) {
  const { address } = useAccount();
  const chainId = useChainId();
  const { signTypedDataAsync } = useSignTypedData();
  const { writeContractAsync } = useWriteContract();
  const { invalidateToken } = useInvalidateListings();

  const [step, setStep] = useState<"idle" | "approving" | "signing" | "submitting">("idle");

  const marketplaceAddress = getMarketplaceAddress(chainId);

  const mutation = useMutation({
    mutationFn: async (params: CreateListingParams) => {
      if (!address) throw new Error("Wallet not connected");
      if (!marketplaceAddress) throw new Error("Marketplace not deployed on this chain");

      // Step 1: Check and request approval
      setStep("approving");

      // Check if already approved
      const isApproved = await checkApproval(
        params.collection,
        params.tokenId,
        address,
        marketplaceAddress
      );

      if (!isApproved) {
        // Request approval for all
        await writeContractAsync({
          address: params.collection,
          abi: erc721Abi,
          functionName: "setApprovalForAll",
          args: [marketplaceAddress, true],
        });
      }

      // Step 2: Build and sign order
      setStep("signing");

      const now = BigInt(Math.floor(Date.now() / 1000));
      const duration = BigInt((params.durationDays ?? 7) * 24 * 60 * 60);

      const order = buildListingOrder({
        maker: address,
        collection: params.collection,
        tokenId: params.tokenId,
        price: params.price,
        paymentToken: params.paymentToken,
        startTime: now,
        endTime: now + duration,
        taker: params.taker,
        tokenStandard: TokenStandard.ERC721,
      });

      // Sign with EIP-712
      const signature = await signTypedDataAsync({
        domain: getEIP712Domain(chainId, marketplaceAddress),
        types: orderTypes,
        primaryType: "Order",
        message: orderToMessage(order),
      });

      // Step 3: Submit to API
      setStep("submitting");

      const listing = await api.listings.create({
        chainId,
        collectionAddress: params.collection,
        tokenId: params.tokenId.toString(),
        takerAddress: params.taker,
        paymentToken: order.paymentToken,
        price: order.price.toString(),
        salt: "0x" + order.salt.toString(16).padStart(64, "0"),
        startTime: Number(order.startTime),
        endTime: Number(order.endTime),
        orderHash: "0x" + "0".repeat(64), // Will be computed by API
        signature,
      });

      // Invalidate queries
      invalidateToken(chainId, params.collection, params.tokenId.toString());

      return listing;
    },
    onSuccess: () => {
      setStep("idle");
      options?.onSuccess?.();
    },
    onError: (error) => {
      setStep("idle");
      options?.onError?.(error as Error);
    },
  });

  const createListing = useCallback(
    (params: CreateListingParams) => mutation.mutateAsync(params),
    [mutation]
  );

  return {
    createListing,
    step,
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

// Convert Order to EIP-712 message format
function orderToMessage(order: Order) {
  return {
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
  };
}
