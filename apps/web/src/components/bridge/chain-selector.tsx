"use client";

/**
 * Chain Selector
 *
 * Dropdown for selecting destination chain for bridging.
 */

import { useState, useRef, useEffect } from "react";
import { getEnabledChains } from "@/../../config/chains";
import type { BridgeDestination } from "@/lib/api";

interface ChainSelectorProps {
  selectedChainId: number | null;
  onSelect: (chainId: number) => void;
  currentChainId: number;
  supportedDestinations?: BridgeDestination[];
  disabled?: boolean;
}

// Chain logos - using simple text/icons for now
const chainLogos: Record<number, { name: string; color: string }> = {
  1: { name: "Ethereum", color: "bg-blue-500" },
  8453: { name: "Base", color: "bg-blue-600" },
  42161: { name: "Arbitrum", color: "bg-cyan-500" },
  10: { name: "Optimism", color: "bg-red-500" },
  137: { name: "Polygon", color: "bg-purple-500" },
  11155111: { name: "Sepolia", color: "bg-blue-400" },
  84532: { name: "Base Sepolia", color: "bg-blue-300" },
};

export function ChainSelector({
  selectedChainId,
  onSelect,
  currentChainId,
  supportedDestinations,
  disabled = false,
}: ChainSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Get available chains - either from supported destinations or all enabled chains
  const availableChains = supportedDestinations
    ? supportedDestinations.map((d) => ({
        id: d.chainId,
        name: d.chainName,
      }))
    : getEnabledChains(true)
        .filter((c) => c.chain.id !== currentChainId)
        .map((c) => ({
          id: c.chain.id,
          name: c.chain.name,
        }));

  const selectedChain = selectedChainId
    ? chainLogos[selectedChainId] || { name: "Unknown", color: "bg-gray-500" }
    : null;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => !disabled && setIsOpen(!isOpen)}
        disabled={disabled}
        className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-muted/50 px-4 py-3 text-left transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
      >
        <div className="flex items-center gap-3">
          {selectedChain ? (
            <>
              <div className={`h-6 w-6 rounded-full ${selectedChain.color}`} />
              <span className="font-medium text-card-foreground">
                {selectedChain.name}
              </span>
            </>
          ) : (
            <span className="text-muted-foreground">Select destination chain</span>
          )}
        </div>
        <svg
          className={`h-5 w-5 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute left-0 right-0 top-full z-20 mt-2 overflow-hidden rounded-lg border border-border bg-card shadow-lg">
          {availableChains.length === 0 ? (
            <div className="px-4 py-3 text-center text-sm text-muted-foreground">
              No supported destinations
            </div>
          ) : (
            availableChains.map((chain) => {
              const chainInfo = chainLogos[chain.id] || { name: chain.name, color: "bg-gray-500" };
              const isSelected = selectedChainId === chain.id;

              return (
                <button
                  key={chain.id}
                  onClick={() => {
                    onSelect(chain.id);
                    setIsOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-muted ${
                    isSelected ? "bg-muted" : ""
                  }`}
                >
                  <div className={`h-6 w-6 rounded-full ${chainInfo.color}`} />
                  <span className="font-medium text-card-foreground">{chainInfo.name}</span>
                  {isSelected && (
                    <svg
                      className="ml-auto h-5 w-5 text-primary"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  )}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

// Simple chain badge for displaying source chain
export function ChainBadge({ chainId }: { chainId: number }) {
  const chainInfo = chainLogos[chainId] || { name: "Unknown", color: "bg-gray-500" };

  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1">
      <div className={`h-4 w-4 rounded-full ${chainInfo.color}`} />
      <span className="text-sm font-medium text-card-foreground">{chainInfo.name}</span>
    </div>
  );
}
