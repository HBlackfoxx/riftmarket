/**
 * Create Offer Hook
 *
 * Hook for creating NFT offers with EIP-712 signatures.
 */

import { useState, useCallback } from "react";
import { useAccount, useChainId, useSignTypedData, useWriteContract } from "wagmi";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import {
  buildOfferOrder,
  getEIP712Domain,
  getMarketplaceAddress,
  orderTypes,
  erc20Abi,
  isNativeToken,
  type Order,
  TokenStandard,
} from "@/lib/contracts";
import { useInvalidateOffers } from "./use-offers";

interface CreateOfferParams {
  collection: `0x${string}`;
  tokenId: bigint;
  price: bigint;
  paymentToken: `0x${string}`;
  durationDays?: number;
}

interface UseCreateOfferOptions {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
}

export function useCreateOffer(options?: UseCreateOfferOptions) {
  const { address } = useAccount();
  const chainId = useChainId();
  const { signTypedDataAsync } = useSignTypedData();
  const { writeContractAsync } = useWriteContract();
  const { invalidateToken, invalidateMaker } = useInvalidateOffers();

  const [step, setStep] = useState<"idle" | "approving" | "signing" | "submitting">("idle");

  const marketplaceAddress = getMarketplaceAddress(chainId);

  const mutation = useMutation({
    mutationFn: async (params: CreateOfferParams) => {
      if (!address) throw new Error("Wallet not connected");
      if (!marketplaceAddress) throw new Error("Marketplace not deployed on this chain");

      // Offers must use ERC20 tokens (not native ETH)
      if (isNativeToken(params.paymentToken)) {
        throw new Error("Offers must use an ERC20 payment token, not native ETH");
      }

      // Step 1: Approve ERC20 spending
      setStep("approving");

      await writeContractAsync({
        address: params.paymentToken,
        abi: erc20Abi,
        functionName: "approve",
        args: [marketplaceAddress, params.price],
      });

      // Step 2: Build and sign order
      setStep("signing");

      const now = BigInt(Math.floor(Date.now() / 1000));
      const duration = BigInt((params.durationDays ?? 7) * 24 * 60 * 60);

      const order = buildOfferOrder({
        maker: address,
        collection: params.collection,
        tokenId: params.tokenId,
        price: params.price,
        paymentToken: params.paymentToken,
        startTime: now,
        endTime: now + duration,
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

      const offer = await api.offers.create({
        chainId,
        collectionAddress: params.collection,
        tokenId: params.tokenId.toString(),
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
      invalidateMaker(address);

      return offer;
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

  const createOffer = useCallback(
    (params: CreateOfferParams) => mutation.mutateAsync(params),
    [mutation]
  );

  return {
    createOffer,
    step,
    isLoading: mutation.isPending,
    error: mutation.error,
  };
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
