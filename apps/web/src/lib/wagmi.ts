import { createConfig, http } from "wagmi";
import { mainnet, base, arbitrum, optimism, polygon, sepolia, baseSepolia } from "wagmi/chains";
import { getDefaultConfig } from "@rainbow-me/rainbowkit";

const projectId = process.env.NEXT_PUBLIC_WALLET_CONNECT_ID || "YOUR_PROJECT_ID";

export const wagmiConfig = getDefaultConfig({
  appName: "Riftmarket",
  projectId,
  chains: [
    mainnet,
    base,
    arbitrum,
    optimism,
    polygon,
    // Testnets (only in development)
    ...(process.env.NODE_ENV === "development" ? [sepolia, baseSepolia] : []),
  ],
  ssr: true,
});
