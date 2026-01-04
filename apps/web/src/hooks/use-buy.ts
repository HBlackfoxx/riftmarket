/**
 * Buy NFT Hook
 *
 * Hook for purchasing NFTs by fulfilling listings.
 */

import { useState, useCallback } from "react";
import { useAccount, useChainId, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useMutation } from "@tanstack/react-query";
import {
  marketplaceAbi,
  getMarketplaceAddress,
  isNativeToken,
  erc20Abi,
  type Order,
  ZERO_ADDRESS,
  OrderType,
  TokenStandard,
} from "@/lib/contracts";
import { useInvalidateListings } from "./use-listings";
import type { Listing } from "@/lib/api";

interface BuyParams {
  listing: Listing;
}

interface UseBuyOptions {
  onSuccess?: (txHash: string) => void;
  onError?: (error: Error) => void;
}

export function useBuy(options?: UseBuyOptions) {
  const { address } = useAccount();
  const chainId = useChainId();
  const { writeContractAsync } = useWriteContract();
  const { invalidateToken, invalidateAll } = useInvalidateListings();

  const [step, setStep] = useState<"idle" | "approving" | "buying" | "confirming">("idle");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>();

  const marketplaceAddress = getMarketplaceAddress(chainId);

  const mutation = useMutation({
    mutationFn: async ({ listing }: BuyParams) => {
      if (!address) throw new Error("Wallet not connected");
      if (!marketplaceAddress) throw new Error("Marketplace not deployed on this chain");

      // Build order from listing data
      const order: Order = {
        maker: listing.makerAddress as `0x${string}`,
        taker: (listing.takerAddress ?? ZERO_ADDRESS) as `0x${string}`,
        collection: listing.collectionAddress as `0x${string}`,
        tokenId: BigInt(listing.tokenId),
        amount: BigInt(1),
        paymentToken: listing.paymentToken as `0x${string}`,
        price: BigInt(listing.price),
        startTime: BigInt(new Date(listing.startTime).getTime() / 1000),
        endTime: BigInt(new Date(listing.endTime).getTime() / 1000),
        salt: BigInt(0), // TODO: Get salt from listing
        orderType: OrderType.LISTING,
        tokenStandard: TokenStandard.ERC721,
      };

      const isEth = isNativeToken(order.paymentToken);

      // Step 1: Approve ERC20 if needed
      if (!isEth) {
        setStep("approving");

        // Request ERC20 approval
        await writeContractAsync({
          address: order.paymentToken,
          abi: erc20Abi,
          functionName: "approve",
          args: [marketplaceAddress, order.price],
        });
      }

      // Step 2: Execute purchase
      setStep("buying");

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
          listing.signature as `0x${string}`,
        ],
        value: isEth ? order.price : undefined,
      });

      setTxHash(hash);
      setStep("confirming");

      // Wait for confirmation would happen via useWaitForTransactionReceipt

      // Invalidate queries
      invalidateToken(
        listing.chainId,
        listing.collectionAddress,
        listing.tokenId
      );
      invalidateAll();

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

  const buy = useCallback(
    (params: BuyParams) => mutation.mutateAsync(params),
    [mutation]
  );

  return {
    buy,
    step,
    txHash,
    isLoading: mutation.isPending,
    error: mutation.error,
  };
}
