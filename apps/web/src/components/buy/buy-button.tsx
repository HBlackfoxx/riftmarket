"use client";

/**
 * Buy Button
 *
 * Button that opens the buy modal when clicked.
 */

import { useState } from "react";
import { BuyModal } from "./buy-modal";
import type { Listing } from "@/lib/api";

interface BuyButtonProps {
  listing: Listing;
  disabled?: boolean;
  className?: string;
}

export function BuyButton({
  listing,
  disabled = false,
  className = "",
}: BuyButtonProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setIsModalOpen(true)}
        disabled={disabled}
        className={`py-2 px-6 rounded-md bg-primary text-primary-foreground font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${className}`}
      >
        Buy Now
      </button>

      <BuyModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        listing={listing}
      />
    </>
  );
}
