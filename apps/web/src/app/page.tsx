import { ConnectButton } from "@rainbow-me/rainbowkit";

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
      {/* Header */}
      <header className="border-b border-gray-800">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-teal-400 to-cyan-500" />
            <span className="text-xl font-bold text-white">Riftmarket</span>
          </div>
          <nav className="hidden items-center gap-6 md:flex">
            <a href="/explore" className="text-gray-400 hover:text-white">
              Explore
            </a>
            <a href="/collections" className="text-gray-400 hover:text-white">
              Collections
            </a>
            <a href="/create" className="text-gray-400 hover:text-white">
              Create
            </a>
          </nav>
          <ConnectButton />
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 py-24 text-center">
        <h1 className="mb-6 text-5xl font-bold tracking-tight text-white md:text-7xl">
          Trade NFTs
          <span className="bg-gradient-to-r from-teal-400 to-cyan-500 bg-clip-text text-transparent">
            {" "}
            Across Chains
          </span>
        </h1>
        <p className="mx-auto mb-8 max-w-2xl text-xl text-gray-400">
          The open-source, cross-chain NFT marketplace. Buy, sell, and bridge NFTs across Ethereum,
          Base, Arbitrum, and more.
        </p>
        <div className="flex justify-center gap-4">
          <a
            href="/explore"
            className="rounded-lg bg-gradient-to-r from-teal-500 to-cyan-500 px-8 py-3 font-semibold text-white transition hover:opacity-90"
          >
            Start Exploring
          </a>
          <a
            href="https://docs.riftmarket.xyz"
            className="rounded-lg border border-gray-700 px-8 py-3 font-semibold text-white transition hover:border-gray-600"
          >
            Documentation
          </a>
        </div>
      </section>

      {/* Features */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="grid gap-8 md:grid-cols-3">
          <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-teal-500/10">
              <svg
                className="h-6 w-6 text-teal-500"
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
            <h3 className="mb-2 text-xl font-semibold text-white">Cross-Chain</h3>
            <p className="text-gray-400">
              Seamlessly bridge and trade NFTs across multiple blockchains with LayerZero
              technology.
            </p>
          </div>
          <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-teal-500/10">
              <svg
                className="h-6 w-6 text-teal-500"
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
            <h3 className="mb-2 text-xl font-semibold text-white">Secure</h3>
            <p className="text-gray-400">
              Built on battle-tested Seaport protocol with EIP-712 signatures for gasless listings.
            </p>
          </div>
          <div className="rounded-xl border border-gray-800 bg-gray-900/50 p-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-teal-500/10">
              <svg
                className="h-6 w-6 text-teal-500"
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
            <h3 className="mb-2 text-xl font-semibold text-white">Open Source</h3>
            <p className="text-gray-400">
              Fully open-source and white-label ready. Fork and deploy your own marketplace.
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 py-8">
        <div className="mx-auto max-w-7xl px-4 text-center text-gray-500">
          <p>Riftmarket - Open Source NFT Marketplace</p>
        </div>
      </footer>
    </main>
  );
}
