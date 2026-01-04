/**
 * Site Configuration
 *
 * This is the main configuration file for white-labeling.
 * Forkers should modify this file to customize their marketplace.
 */

export const siteConfig = {
  // Branding
  name: "Riftmarket",
  description: "Cross-chain NFT marketplace",
  tagline: "Trade NFTs across chains",

  // URLs
  url: "https://riftmarket.xyz",
  docsUrl: "https://docs.riftmarket.xyz",

  // Social links
  links: {
    twitter: "https://twitter.com/riftmarket",
    discord: "https://discord.gg/riftmarket",
    github: "https://github.com/riftmarket/riftmarket",
  },

  // Legal
  legal: {
    termsUrl: "/terms",
    privacyUrl: "/privacy",
    copyrightYear: 2024,
    companyName: "Riftmarket",
  },

  // SEO
  seo: {
    defaultTitle: "Riftmarket - Cross-Chain NFT Marketplace",
    titleTemplate: "%s | Riftmarket",
    defaultDescription:
      "Trade NFTs across Ethereum, Base, Arbitrum, and more. The open-source, cross-chain NFT marketplace.",
  },

  // Feature toggles (simple, use features.ts for detailed flags)
  showTestnets: process.env.NODE_ENV === "development",
} as const;

export type SiteConfig = typeof siteConfig;
