import { http, cookieStorage, createConfig, createStorage } from "wagmi";
import { mainnet, base, arbitrum, optimism, polygon, sepolia, baseSepolia, foundry } from "wagmi/chains";
import { injected, coinbaseWallet, walletConnect } from "wagmi/connectors";

const projectId = process.env.NEXT_PUBLIC_WALLET_CONNECT_ID;

// Chains configuration
export const chains = [
  mainnet,
  base,
  arbitrum,
  optimism,
  polygon,
  // Testnets & local (only in development)
  ...(process.env.NODE_ENV === "development" ? [sepolia, baseSepolia, foundry] : []),
] as const;

// Build connectors - only include WalletConnect if project ID is configured
const connectors = [
  injected(),
  coinbaseWallet({ appName: "Riftmarket" }),
  // Only add WalletConnect if project ID is set
  ...(projectId ? [walletConnect({ projectId })] : []),
];

// Wagmi config - works on both server and client
export const wagmiConfig = createConfig({
  chains,
  connectors,
  transports: {
    [mainnet.id]: http(),
    [base.id]: http(),
    [arbitrum.id]: http(),
    [optimism.id]: http(),
    [polygon.id]: http(),
    [sepolia.id]: http(),
    [baseSepolia.id]: http(),
    [foundry.id]: http("http://localhost:8545"),
  },
  ssr: true,
  storage: createStorage({
    storage: cookieStorage,
  }),
});
