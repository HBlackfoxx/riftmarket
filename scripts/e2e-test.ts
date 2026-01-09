/**
 * Riftmarket E2E Test Script
 *
 * This script tests the API endpoints and verifies the full stack is working:
 * 1. Checks Anvil is running
 * 2. Checks API is running
 * 3. Tests health endpoints
 * 4. Tests collections endpoint
 * 5. Verifies marketplace contract is deployed
 *
 * For full on-chain trading tests, use: make e2e
 *
 * Prerequisites:
 * - Anvil running on localhost:8545
 * - Marketplace contracts deployed (make deploy-local)
 * - API running on localhost:8080 (make dev)
 *
 * Usage:
 *   pnpm run e2e
 */

import {
  createPublicClient,
  http,
  type Address,
} from "viem";
import { foundry } from "viem/chains";

// ============================================================================
// Configuration
// ============================================================================

const config = {
  rpcUrl: "http://localhost:8545",
  apiUrl: "http://localhost:8080",
  chainId: 31337,
  marketplace: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9" as Address,
};

// ============================================================================
// Helpers
// ============================================================================

function log(step: string, message: string) {
  console.log(`[${step}] ${message}`);
}

function success(message: string) {
  console.log(`\x1b[32m✓ ${message}\x1b[0m`);
}

function error(message: string) {
  console.error(`\x1b[31m✗ ${message}\x1b[0m`);
  process.exit(1);
}

// ============================================================================
// Main Test Flow
// ============================================================================

async function main() {
  console.log("=".repeat(60));
  console.log("  Riftmarket E2E Test");
  console.log("=".repeat(60));
  console.log("");

  // Setup client
  const publicClient = createPublicClient({
    chain: foundry,
    transport: http(config.rpcUrl),
  });

  log("CONFIG", `RPC: ${config.rpcUrl}`);
  log("CONFIG", `API: ${config.apiUrl}`);
  log("CONFIG", `Marketplace: ${config.marketplace}`);
  console.log("");

  // ============================================================================
  // Step 1: Check Anvil is running
  // ============================================================================
  log("STEP 1", "Checking Anvil...");

  try {
    const blockNumber = await publicClient.getBlockNumber();
    success(`Anvil running, block: ${blockNumber}`);
  } catch (e) {
    error("Anvil not running. Start with: make anvil");
  }

  // ============================================================================
  // Step 2: Check API is running
  // ============================================================================
  log("STEP 2", "Checking API...");

  try {
    const healthResponse = await fetch(`${config.apiUrl}/health`);
    if (!healthResponse.ok) throw new Error("API not healthy");
    success("API running");
  } catch (e) {
    error("API not running. Start with: make dev");
  }

  // ============================================================================
  // Step 3: Test health endpoint
  // ============================================================================
  log("STEP 3", "Testing health endpoint...");

  try {
    const healthResponse = await fetch(`${config.apiUrl}/health`);
    const health = await healthResponse.json();
    success(`Health check: ${JSON.stringify(health)}`);
  } catch (e) {
    error(`Health check failed: ${e}`);
  }

  // ============================================================================
  // Step 4: Test collections endpoint
  // ============================================================================
  log("STEP 4", "Testing collections endpoint...");

  try {
    const collectionsResponse = await fetch(`${config.apiUrl}/api/v1/collections/`);
    const collections = await collectionsResponse.json();
    success(`Collections: ${collections.collections?.length || 0} found`);
  } catch (e) {
    error(`Collections endpoint failed: ${e}`);
  }

  // ============================================================================
  // Step 5: Check marketplace contract
  // ============================================================================
  log("STEP 5", "Checking marketplace contract...");

  try {
    const code = await publicClient.getBytecode({ address: config.marketplace });
    if (!code || code === "0x") {
      error("Marketplace not deployed. Run: make deploy-local");
    }
    success("Marketplace contract deployed");
  } catch (e) {
    error(`Marketplace check failed: ${e}`);
  }

  // ============================================================================
  // Step 6: Test listings endpoint
  // ============================================================================
  log("STEP 6", "Testing listings endpoint...");

  try {
    const listingsResponse = await fetch(
      `${config.apiUrl}/api/v1/listings/collection/${config.chainId}/${config.marketplace}`
    );
    const listings = await listingsResponse.json();
    success(`Listings endpoint works: ${listings.listings?.length || 0} listings`);
  } catch (e) {
    error(`Listings endpoint failed: ${e}`);
  }

  // ============================================================================
  // Summary
  // ============================================================================
  console.log("");
  console.log("=".repeat(60));
  console.log("  E2E Test Summary");
  console.log("=".repeat(60));
  console.log("");
  console.log("\x1b[32mAll checks passed!\x1b[0m");
  console.log("");
  console.log("To run the full on-chain trading test flow:");
  console.log("  make e2e");
  console.log("");
  console.log("This will:");
  console.log("  1. Deploy a test NFT collection");
  console.log("  2. Mint NFTs to test wallets");
  console.log("  3. Create and fulfill listings");
  console.log("  4. Verify transfers and payments");
  console.log("");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
