/**
 * API Configuration
 *
 * Settings for the backend API and external services.
 */

export const apiConfig = {
  // API endpoints
  baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080",
  wsUrl: process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8080",
  graphqlPath: "/graphql",
  restPrefix: "/api/v1",

  // Rate limiting
  rateLimit: {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 100, // requests per window
    maxRequestsAuth: 200, // authenticated users get higher limit
  },

  // Pagination
  pagination: {
    defaultLimit: 20,
    maxLimit: 100,
  },

  // Cache TTLs (in seconds)
  cache: {
    collection: 60, // 1 minute
    token: 30, // 30 seconds
    listing: 10, // 10 seconds (more volatile)
    floorPrice: 30,
    userProfile: 300, // 5 minutes
  },

  // Timeouts
  timeouts: {
    request: 30000, // 30 seconds
    upload: 120000, // 2 minutes
  },

  // File uploads
  uploads: {
    maxSize: 50 * 1024 * 1024, // 50MB
    allowedTypes: ["image/jpeg", "image/png", "image/gif", "image/webp"],
  },
} as const;

export type ApiConfig = typeof apiConfig;
