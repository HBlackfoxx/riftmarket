import { ConnectButton } from "@rainbow-me/rainbowkit";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b border-border bg-background/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-primary" />
            <span className="text-xl font-bold text-foreground">Riftmarket</span>
          </div>
          <nav className="hidden items-center gap-6 md:flex">
            <a
              href="/explore"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Explore
            </a>
            <a
              href="/collections"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              Collections
            </a>
            <a
              href="/my-nfts"
              className="text-muted-foreground transition-colors hover:text-foreground"
            >
              My NFTs
            </a>
          </nav>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <ConnectButton />
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 py-24 text-center">
        <h1 className="mb-6 text-5xl font-bold tracking-tight text-foreground md:text-7xl">
          Trade NFTs
          <span className="text-primary"> Across Chains</span>
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-xl text-muted-foreground">
          The open-source, cross-chain NFT marketplace. Buy, sell, and bridge NFTs across
          Ethereum, Base, Arbitrum, and more.
        </p>
        <div className="flex justify-center gap-4">
          <a
            href="/explore"
            className="rounded-lg bg-primary px-8 py-3 font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Start Exploring
          </a>
          <a
            href="https://docs.riftmarket.xyz"
            className="rounded-lg border border-border bg-secondary px-8 py-3 font-semibold text-secondary-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
          >
            Documentation
          </a>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-lg">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <svg
                className="h-6 w-6 text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <h3 className="mb-2 text-xl font-semibold text-card-foreground">Cross-Chain</h3>
            <p className="text-muted-foreground">
              Seamlessly bridge and trade NFTs across multiple blockchains with LayerZero
              technology.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-lg">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <svg
                className="h-6 w-6 text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
            </div>
            <h3 className="mb-2 text-xl font-semibold text-card-foreground">Secure</h3>
            <p className="text-muted-foreground">
              Built on battle-tested Seaport protocol with EIP-712 signatures for gasless
              listings.
            </p>
          </div>
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-lg">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <svg
                className="h-6 w-6 text-primary"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"
                />
              </svg>
            </div>
            <h3 className="mb-2 text-xl font-semibold text-card-foreground">Open Source</h3>
            <p className="text-muted-foreground">
              Fully open-source and white-label ready. Fork and deploy your own marketplace.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-muted-foreground">
          <p>Riftmarket - Open Source NFT Marketplace</p>
        </div>
      </footer>
    </main>
  );
}
