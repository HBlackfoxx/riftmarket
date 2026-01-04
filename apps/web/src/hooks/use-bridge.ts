/**
 * Bridge Hooks
 *
 * Hooks for cross-chain NFT bridging with LayerZero v2.
 */

import { useState, useCallback } from "react";
import { useAccount, useChainId, useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { readContract } from "@wagmi/core";
import { wagmiConfig } from "@/lib/wagmi";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, type BridgeTransfer, type BridgeFeeEstimate, type BridgeDestination } from "@/lib/api";
import { bridgeAbi, erc721Abi, getBridgeAddress, buildBridgeParams } from "@/lib/contracts";

// ============================================================================
// Query Keys
// ============================================================================

export const bridgeKeys = {
  all: ["bridge"] as const,
  feeEstimate: (sourceChainId: number, destChainId: number, collection: string, tokenId: string) =>
    [...bridgeKeys.all, "fee", sourceChainId, destChainId, collection, tokenId] as const,
  destinations: (chainId: number, collection: string) =>
    [...bridgeKeys.all, "destinations", chainId, collection] as const,
  transfer: (id: string) => [...bridgeKeys.all, "transfer", id] as const,
  transferStatus: (id: string) => [...bridgeKeys.all, "status", id] as const,
  userTransfers: (address: string) => [...bridgeKeys.all, "user", address] as const,
};

// ============================================================================
// Fee Estimation Hook
// ============================================================================

interface UseEstimateBridgeFeeParams {
  sourceChainId: number;
  destChainId: number;
  collectionAddress: string;
  tokenId: string;
  enabled?: boolean;
}

export function useEstimateBridgeFee({
  sourceChainId,
  destChainId,
  collectionAddress,
  tokenId,
  enabled = true,
}: UseEstimateBridgeFeeParams) {
  return useQuery({
    queryKey: bridgeKeys.feeEstimate(sourceChainId, destChainId, collectionAddress, tokenId),
    queryFn: async () => {
      const response = await api.bridge.estimateFee({
        sourceChainId,
        destChainId,
        collectionAddress,
        tokenId,
      });
      return response.estimate;
    },
    enabled: enabled && sourceChainId > 0 && destChainId > 0 && !!collectionAddress && !!tokenId,
    staleTime: 60 * 1000, // 1 minute
    refetchInterval: 60 * 1000, // Refetch every minute for fresh estimates
  });
}

// ============================================================================
// Supported Destinations Hook
// ============================================================================

interface UseDestinationsParams {
  chainId: number;
  collectionAddress: string;
  enabled?: boolean;
}

export function useBridgeDestinations({
  chainId,
  collectionAddress,
  enabled = true,
}: UseDestinationsParams) {
  return useQuery({
    queryKey: bridgeKeys.destinations(chainId, collectionAddress),
    queryFn: async () => {
      const response = await api.bridge.getDestinations(chainId, collectionAddress);
      return response.destinations;
    },
    enabled: enabled && chainId > 0 && !!collectionAddress,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
}

// ============================================================================
// Transfer Status Hook
// ============================================================================

interface UseTransferStatusParams {
  transferId: string;
  enabled?: boolean;
  refetchInterval?: number;
}

export function useTransferStatus({
  transferId,
  enabled = true,
  refetchInterval = 10000, // 10 seconds
}: UseTransferStatusParams) {
  return useQuery({
    queryKey: bridgeKeys.transferStatus(transferId),
    queryFn: async () => {
      const response = await api.bridge.getTransferStatus(transferId);
      return response.status;
    },
    enabled: enabled && !!transferId,
    refetchInterval: (query) => {
      // Stop polling once transfer is completed or failed
      const status = query.state.data?.status;
      if (status === "DELIVERED" || status === "FAILED") {
        return false;
      }
      return refetchInterval;
    },
  });
}

// ============================================================================
// User Transfers Hook
// ============================================================================

interface UseUserTransfersParams {
  address?: string;
  limit?: number;
  offset?: number;
  enabled?: boolean;
}

export function useUserTransfers({
  address,
  limit = 20,
  offset = 0,
  enabled = true,
}: UseUserTransfersParams) {
  return useQuery({
    queryKey: bridgeKeys.userTransfers(address ?? ""),
    queryFn: async () => {
      if (!address) throw new Error("Address required");
      const response = await api.bridge.getTransfers(address, { limit, offset });
      return response;
    },
    enabled: enabled && !!address,
    staleTime: 30 * 1000, // 30 seconds
  });
}

// ============================================================================
// Single Transfer Hook
// ============================================================================

export function useTransfer(transferId: string) {
  return useQuery({
    queryKey: bridgeKeys.transfer(transferId),
    queryFn: async () => {
      const response = await api.bridge.getTransfer(transferId);
      return response.transfer;
    },
    enabled: !!transferId,
  });
}

// ============================================================================
// Bridge Transaction Hook
// ============================================================================

interface BridgeNFTParams {
  collection: `0x${string}`;
  tokenId: bigint;
  destChainId: number;
  receiver?: `0x${string}`;
}

interface UseBridgeNFTOptions {
  onSuccess?: (transfer: BridgeTransfer) => void;
  onError?: (error: Error) => void;
}

export function useBridgeNFT(options?: UseBridgeNFTOptions) {
  const { address } = useAccount();
  const chainId = useChainId();
  const queryClient = useQueryClient();
  const { writeContractAsync, data: hash } = useWriteContract();
  const { isLoading: isConfirming, isSuccess: isConfirmed } = useWaitForTransactionReceipt({
    hash,
  });

  const [step, setStep] = useState<"idle" | "approving" | "estimating" | "bridging" | "confirming" | "tracking">("idle");
  const [transferId, setTransferId] = useState<string | null>(null);

  const bridgeAddress = getBridgeAddress(chainId);

  const mutation = useMutation({
    mutationFn: async (params: BridgeNFTParams) => {
      if (!address) throw new Error("Wallet not connected");
      if (!bridgeAddress) throw new Error("Bridge not deployed on this chain");

      const receiver = params.receiver ?? address;

      // Step 1: Check and request approval
      setStep("approving");

      const isApproved = await checkBridgeApproval(
        params.collection,
        params.tokenId,
        address,
        bridgeAddress
      );

      if (!isApproved) {
        await writeContractAsync({
          address: params.collection,
          abi: erc721Abi,
          functionName: "setApprovalForAll",
          args: [bridgeAddress, true],
        });
      }

      // Step 2: Get fee estimate from contract
      setStep("estimating");

      const bridgeParams = buildBridgeParams({
        destChainId: params.destChainId,
        collection: params.collection,
        tokenId: params.tokenId,
        receiver,
      });

      if (!bridgeParams) throw new Error("Unsupported destination chain");

      const [nativeFee] = await readContract(wagmiConfig, {
        address: bridgeAddress,
        abi: bridgeAbi,
        functionName: "quoteBridge",
        args: [bridgeParams],
      });

      // Step 3: Execute bridge transaction
      setStep("bridging");

      const txHash = await writeContractAsync({
        address: bridgeAddress,
        abi: bridgeAbi,
        functionName: "bridge",
        args: [bridgeParams],
        value: nativeFee,
      });

      // Step 4: Create transfer record in API
      setStep("tracking");

      const response = await api.bridge.initiateTransfer({
        sourceChainId: chainId,
        destChainId: params.destChainId,
        collectionAddress: params.collection,
        tokenId: params.tokenId.toString(),
        senderAddress: address,
        receiverAddress: receiver,
        sourceTxHash: txHash,
        nativeFee: nativeFee.toString(),
      });

      setTransferId(response.transfer.id);

      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: bridgeKeys.userTransfers(address) });

      return response.transfer;
    },
    onSuccess: (transfer) => {
      setStep("idle");
      options?.onSuccess?.(transfer);
    },
    onError: (error) => {
      setStep("idle");
      options?.onError?.(error as Error);
    },
  });

  const bridgeNFT = useCallback(
    (params: BridgeNFTParams) => mutation.mutateAsync(params),
    [mutation]
  );

  const reset = useCallback(() => {
    setStep("idle");
    setTransferId(null);
    mutation.reset();
  }, [mutation]);

  return {
    bridgeNFT,
    reset,
    step,
    transferId,
    isLoading: mutation.isPending || isConfirming,
    isConfirming,
    isConfirmed,
    error: mutation.error,
    txHash: hash,
  };
}

// ============================================================================
// Bridge Approval Hook
// ============================================================================

export function useBridgeApproval(collection: `0x${string}`, tokenId: bigint) {
  const { address } = useAccount();
  const chainId = useChainId();
  const { writeContractAsync } = useWriteContract();

  const bridgeAddress = getBridgeAddress(chainId);

  const { data: isApproved, refetch } = useQuery({
    queryKey: ["bridge", "approval", chainId, collection, tokenId.toString(), address],
    queryFn: async () => {
      if (!address || !bridgeAddress) return false;
      return checkBridgeApproval(collection, tokenId, address, bridgeAddress);
    },
    enabled: !!address && !!bridgeAddress,
  });

  const approve = useCallback(async () => {
    if (!bridgeAddress) throw new Error("Bridge not deployed on this chain");

    await writeContractAsync({
      address: collection,
      abi: erc721Abi,
      functionName: "setApprovalForAll",
      args: [bridgeAddress, true],
    });

    // Refetch approval status
    await refetch();
  }, [bridgeAddress, collection, writeContractAsync, refetch]);

  return {
    isApproved: isApproved ?? false,
    approve,
    refetch,
  };
}

// ============================================================================
// Query Invalidation Hooks
// ============================================================================

export function useInvalidateBridgeTransfers() {
  const queryClient = useQueryClient();

  const invalidateUser = useCallback(
    (address: string) => {
      queryClient.invalidateQueries({ queryKey: bridgeKeys.userTransfers(address) });
    },
    [queryClient]
  );

  const invalidateTransfer = useCallback(
    (transferId: string) => {
      queryClient.invalidateQueries({ queryKey: bridgeKeys.transfer(transferId) });
      queryClient.invalidateQueries({ queryKey: bridgeKeys.transferStatus(transferId) });
    },
    [queryClient]
  );

  return { invalidateUser, invalidateTransfer };
}

// ============================================================================
// Helper Functions
// ============================================================================

async function checkBridgeApproval(
  collection: `0x${string}`,
  tokenId: bigint,
  owner: `0x${string}`,
  bridge: `0x${string}`
): Promise<boolean> {
  try {
    // Check if approved for all
    const isApprovedForAll = await readContract(wagmiConfig, {
      address: collection,
      abi: erc721Abi,
      functionName: "isApprovedForAll",
      args: [owner, bridge],
    });

    if (isApprovedForAll) return true;

    // Check single token approval
    const approved = await readContract(wagmiConfig, {
      address: collection,
      abi: erc721Abi,
      functionName: "getApproved",
      args: [tokenId],
    });

    return approved?.toLowerCase() === bridge.toLowerCase();
  } catch (error) {
    console.error("Error checking bridge approval:", error);
    return false;
  }
}
