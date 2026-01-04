"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { WagmiProvider, State } from "wagmi";
import { RainbowKitProvider, darkTheme, lightTheme, getDefaultWallets } from "@rainbow-me/rainbowkit";
import { ThemeProvider, useTheme } from "next-themes";
import { useState, useEffect, type ReactNode } from "react";
import { wagmiConfig } from "@/lib/wagmi";

import "@rainbow-me/rainbowkit/styles.css";

// RainbowKit wrapper that responds to theme changes
function RainbowKitWrapper({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Use dark theme as default to match defaultTheme="dark" in ThemeProvider
  // This ensures server and client render the same initial theme
  const isDark = mounted ? resolvedTheme === "dark" : true;

  const rainbowTheme = isDark
    ? darkTheme({
        accentColor: "#0d9488", // teal-600
        accentColorForeground: "white",
        borderRadius: "medium",
      })
    : lightTheme({
        accentColor: "#0d9488", // teal-600
        accentColorForeground: "white",
        borderRadius: "medium",
      });

  return <RainbowKitProvider theme={rainbowTheme}>{children}</RainbowKitProvider>;
}

export function Providers({
  children,
  initialState
}: {
  children: ReactNode;
  initialState?: State;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            gcTime: 10 * 60 * 1000, // 10 minutes
          },
        },
      })
  );

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      disableTransitionOnChange
    >
      <WagmiProvider config={wagmiConfig} initialState={initialState}>
        <QueryClientProvider client={queryClient}>
          <RainbowKitWrapper>{children}</RainbowKitWrapper>
        </QueryClientProvider>
      </WagmiProvider>
    </ThemeProvider>
  );
}
