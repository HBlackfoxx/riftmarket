"use client";

/**
 * Cancel Offer Button
 *
 * Button to cancel an offer you made.
 */

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { offerKeys } from "@/hooks/use-offers";
import type { Offer } from "@/lib/api";

interface CancelOfferButtonProps {
  offer: Offer;
  onSuccess?: () => void;
  className?: string;
}

export function CancelOfferButton({
  offer,
  onSuccess,
  className = "",
}: CancelOfferButtonProps) {
  const [showConfirm, setShowConfirm] = useState(false);
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => api.offers.cancel(offer.id),
    onSuccess: () => {
      // Invalidate queries
      queryClient.invalidateQueries({ queryKey: offerKeys.all });
      onSuccess?.();
      setShowConfirm(false);
    },
  });

  if (showConfirm) {
    return (
      <div className="flex gap-2">
        <button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="py-2 px-4 rounded-md bg-destructive text-destructive-foreground font-medium hover:bg-destructive/90 disabled:opacity-50 transition-colors"
        >
          {mutation.isPending ? "Cancelling..." : "Confirm"}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          disabled={mutation.isPending}
          className="py-2 px-4 rounded-md border border-border text-foreground hover:bg-accent transition-colors"
        >
          Back
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className={`py-2 px-4 rounded-md border border-border text-foreground font-medium hover:bg-accent transition-colors ${className}`}
    >
      Cancel
    </button>
  );
}
