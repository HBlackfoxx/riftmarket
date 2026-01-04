/**
 * Feature Flags Configuration
 *
 * Controls which features are enabled in the marketplace.
 * Forkers can toggle features on/off based on their needs.
 */

export interface FeatureFlags {
  // Core trading
  listings: boolean;
  offers: boolean;
  auctions: {
    english: boolean;
    dutch: boolean;
  };

  // Cross-chain
  crossChain: boolean;
  bridging: boolean;

  // Discovery
  search: boolean;
  filters: boolean;
  trending: boolean;
  rarity: boolean;

  // User features
  profiles: boolean;
  favorites: boolean;
  notifications: boolean;
  activityFeed: boolean;

  // Creator tools
  collectionCreation: boolean;
  royaltyConfig: boolean;

  // Advanced
  bulkOperations: boolean;
  cart: boolean;
  analytics: boolean;

  // Admin
  adminPanel: boolean;
  moderation: boolean;
}

/**
 * Default feature flags
 * Phase 1-2: Core features only
 * Phase 3+: Cross-chain and advanced features
 */
export const featureFlags: FeatureFlags = {
  // Core trading - Phase 2
  listings: true,
  offers: true,
  auctions: {
    english: false, // Phase 4
    dutch: false, // Phase 4
  },

  // Cross-chain - Phase 3
  crossChain: false,
  bridging: false,

  // Discovery - Phase 2
  search: true,
  filters: true,
  trending: false, // Phase 4
  rarity: false, // Phase 4

  // User features
  profiles: true, // Phase 2 (basic)
  favorites: false, // Phase 4
  notifications: false, // Phase 4
  activityFeed: false, // Phase 4

  // Creator tools
  collectionCreation: false, // Phase 4
  royaltyConfig: true, // Phase 2

  // Advanced - Phase 4
  bulkOperations: false,
  cart: false,
  analytics: false,

  // Admin - Phase 4
  adminPanel: false,
  moderation: false,
};

/**
 * Check if a feature is enabled
 */
export function isFeatureEnabled(
  feature: keyof Omit<FeatureFlags, "auctions">
): boolean {
  return featureFlags[feature] as boolean;
}

/**
 * Check if an auction type is enabled
 */
export function isAuctionEnabled(type: "english" | "dutch"): boolean {
  return featureFlags.auctions[type];
}

/**
 * Get all enabled features as a list
 */
export function getEnabledFeatures(): string[] {
  const enabled: string[] = [];

  for (const [key, value] of Object.entries(featureFlags)) {
    if (key === "auctions") {
      if ((value as FeatureFlags["auctions"]).english)
        enabled.push("auctions.english");
      if ((value as FeatureFlags["auctions"]).dutch)
        enabled.push("auctions.dutch");
    } else if (value === true) {
      enabled.push(key);
    }
  }

  return enabled;
}
