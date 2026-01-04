"use client";

/**
 * Cancel Offer Button
 *
 * Button to cancel an offer you made with inline confirmation.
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
      <div className="flex items-center gap-2">
        <button
          onClick={() => mutation.mutate()}
          disabled={mutation.isPending}
          className="rounded-lg bg-destructive py-2 px-3 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {mutation.isPending ? (
            <span className="flex items-center gap-2">
              <div className="h-3 w-3 animate-spin rounded-full border-2 border-destructive-foreground/30 border-t-destructive-foreground" />
              Cancelling...
            </span>
          ) : (
            "Confirm"
          )}
        </button>
        <button
          onClick={() => setShowConfirm(false)}
          disabled={mutation.isPending}
          className="rounded-lg border border-border bg-secondary py-2 px-3 text-sm font-medium text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          Back
        </button>
      </div>
    );
  }

  return (
    <button
      onClick={() => setShowConfirm(true)}
      className={`rounded-lg border border-border bg-secondary py-2 px-4 text-sm font-medium text-secondary-foreground transition-colors hover:border-destructive/50 hover:bg-destructive/10 hover:text-destructive ${className}`}
    >
      Cancel
    </button>
  );
}
