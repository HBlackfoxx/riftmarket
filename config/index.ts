/**
 * Configuration Index
 *
 * Re-exports all configuration for easy importing.
 *
 * Usage:
 *   import { siteConfig, getChainConfig, isFeatureEnabled } from '@/config'
 */

export { siteConfig, type SiteConfig } from "./site";
export {
  chainConfigs,
  getChainConfig,
  getEnabledChains,
  getChains,
  type ChainConfig,
} from "./chains";
export {
  featureFlags,
  isFeatureEnabled,
  isAuctionEnabled,
  getEnabledFeatures,
  type FeatureFlags,
} from "./features";
export { apiConfig, type ApiConfig } from "./api";
