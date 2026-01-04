/**
 * Formatting Utilities
 *
 * Functions for formatting prices, addresses, and other display values.
 */

import { formatUnits, parseUnits } from "viem";

// ============================================================================
// Address Formatting
// ============================================================================

/**
 * Truncate an Ethereum address for display
 * @param address Full address
 * @param startChars Characters to show at start (default 6)
 * @param endChars Characters to show at end (default 4)
 */
export function truncateAddress(
  address: string,
  startChars = 6,
  endChars = 4
): string {
  if (!address) return "";
  if (address.length <= startChars + endChars) return address;
  return `${address.slice(0, startChars)}...${address.slice(-endChars)}`;
}

/**
 * Check if an address is valid
 */
export function isValidAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

/**
 * Normalize address to lowercase checksummed format
 */
export function normalizeAddress(address: string): `0x${string}` {
  return address.toLowerCase() as `0x${string}`;
}

// ============================================================================
// Price Formatting
// ============================================================================

/**
 * Format a wei amount to a human-readable price
 * @param wei Amount in wei (as string or bigint)
 * @param decimals Token decimals (default 18 for ETH)
 * @param maxDecimals Maximum decimal places to show
 */
export function formatPrice(
  wei: string | bigint,
  decimals = 18,
  maxDecimals = 4
): string {
  const value = typeof wei === "string" ? BigInt(wei) : wei;
  const formatted = formatUnits(value, decimals);
  const num = parseFloat(formatted);

  if (num === 0) return "0";
  if (num < 0.0001) return "< 0.0001";

  // Remove trailing zeros
  return num.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

/**
 * Format a price with currency symbol
 */
export function formatPriceWithSymbol(
  wei: string | bigint,
  symbol = "ETH",
  decimals = 18
): string {
  return `${formatPrice(wei, decimals)} ${symbol}`;
}

/**
 * Parse a human-readable price to wei
 */
export function parsePrice(price: string, decimals = 18): bigint {
  // Remove commas and whitespace
  const cleaned = price.replace(/,/g, "").trim();
  return parseUnits(cleaned, decimals);
}

/**
 * Format USD price
 */
export function formatUSD(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format large numbers with K, M, B suffixes
 */
export function formatCompact(value: number): string {
  if (value < 1000) return value.toFixed(0);
  if (value < 1000000) return `${(value / 1000).toFixed(1)}K`;
  if (value < 1000000000) return `${(value / 1000000).toFixed(1)}M`;
  return `${(value / 1000000000).toFixed(1)}B`;
}

// ============================================================================
// Time Formatting
// ============================================================================

/**
 * Format a timestamp to relative time (e.g., "2 hours ago", "in 3 days")
 */
export function formatRelativeTime(timestamp: number | Date): string {
  const now = Date.now();
  const time = typeof timestamp === "number" ? timestamp * 1000 : timestamp.getTime();
  const diff = time - now;
  const absDiff = Math.abs(diff);
  const isPast = diff < 0;

  const seconds = Math.floor(absDiff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  let value: number;
  let unit: string;

  if (days > 0) {
    value = days;
    unit = days === 1 ? "day" : "days";
  } else if (hours > 0) {
    value = hours;
    unit = hours === 1 ? "hour" : "hours";
  } else if (minutes > 0) {
    value = minutes;
    unit = minutes === 1 ? "minute" : "minutes";
  } else {
    value = seconds;
    unit = seconds === 1 ? "second" : "seconds";
  }

  if (isPast) {
    return `${value} ${unit} ago`;
  }
  return `in ${value} ${unit}`;
}

/**
 * Format a Unix timestamp to a date string
 */
export function formatDate(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Format a Unix timestamp to a datetime string
 */
export function formatDateTime(timestamp: number): string {
  return new Date(timestamp * 1000).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

/**
 * Check if a timestamp is in the past
 */
export function isExpired(timestamp: number): boolean {
  return timestamp * 1000 < Date.now();
}

/**
 * Check if a timestamp is in the future
 */
export function isNotStarted(timestamp: number): boolean {
  return timestamp * 1000 > Date.now();
}

// ============================================================================
// Token ID Formatting
// ============================================================================

/**
 * Format a token ID for display
 * Shortens very long token IDs
 */
export function formatTokenId(tokenId: string | bigint): string {
  const str = tokenId.toString();
  if (str.length <= 8) return str;
  return `${str.slice(0, 4)}...${str.slice(-4)}`;
}

// ============================================================================
// Transaction Hash Formatting
// ============================================================================

/**
 * Truncate a transaction hash for display
 */
export function truncateTxHash(hash: string): string {
  if (!hash) return "";
  return `${hash.slice(0, 10)}...${hash.slice(-8)}`;
}

/**
 * Get block explorer URL for a transaction
 */
export function getExplorerTxUrl(hash: string, explorerUrl: string): string {
  return `${explorerUrl}/tx/${hash}`;
}

/**
 * Get block explorer URL for an address
 */
export function getExplorerAddressUrl(address: string, explorerUrl: string): string {
  return `${explorerUrl}/address/${address}`;
}

/**
 * Get block explorer URL for a token
 */
export function getExplorerTokenUrl(
  collection: string,
  tokenId: string,
  explorerUrl: string
): string {
  return `${explorerUrl}/token/${collection}?a=${tokenId}`;
}

// ============================================================================
// Percentage Formatting
// ============================================================================

/**
 * Format a percentage
 * @param value Percentage as a decimal (0.05 = 5%)
 */
export function formatPercentage(value: number, decimals = 1): string {
  return `${(value * 100).toFixed(decimals)}%`;
}

/**
 * Format basis points to percentage
 * @param bps Basis points (500 = 5%)
 */
export function formatBasisPoints(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}
