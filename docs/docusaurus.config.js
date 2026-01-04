// @ts-check
import { themes as prismThemes } from 'prism-react-renderer';

/** @type {import('@docusaurus/types').Config} */
const config = {
  title: 'Riftmarket Docs',
  tagline: 'Cross-chain NFT marketplace documentation',
  favicon: 'img/favicon.ico',

  url: 'https://docs.riftmarket.xyz',
  baseUrl: '/',

  organizationName: 'yourorg',
  projectName: 'nft-marketplace',

  onBrokenLinks: 'throw',
  onBrokenMarkdownLinks: 'warn',

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      /** @type {import('@docusaurus/preset-classic').Options} */
      ({
        docs: {
          sidebarPath: './sidebars.js',
          editUrl: 'https://github.com/yourorg/nft-marketplace/tree/main/docs/',
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      }),
    ],
  ],

  themeConfig:
    /** @type {import('@docusaurus/preset-classic').ThemeConfig} */
    ({
      image: 'img/social-card.jpg',
      navbar: {
        title: 'Riftmarket',
        logo: {
          alt: 'Riftmarket Logo',
          src: 'img/logo.svg',
        },
        items: [
          {
            type: 'docSidebar',
            sidebarId: 'docsSidebar',
            position: 'left',
            label: 'Docs',
          },
          {
            href: '/docs/api-reference/overview',
            label: 'API Reference',
            position: 'left',
          },
          {
            href: 'https://github.com/yourorg/nft-marketplace',
            label: 'GitHub',
            position: 'right',
          },
        ],
      },
      footer: {
        style: 'dark',
        links: [
          {
            title: 'Docs',
            items: [
              { label: 'Getting Started', to: '/docs/getting-started/quickstart' },
              { label: 'API Reference', to: '/docs/api-reference/overview' },
              { label: 'SDK', to: '/docs/sdk/javascript' },
            ],
          },
          {
            title: 'Community',
            items: [
              { label: 'Discord', href: 'https://discord.gg/riftmarket' },
              { label: 'Twitter', href: 'https://twitter.com/riftmarket' },
            ],
          },
          {
            title: 'More',
            items: [
              { label: 'GitHub', href: 'https://github.com/yourorg/nft-marketplace' },
            ],
          },
        ],
        copyright: `Copyright © ${new Date().getFullYear()} Riftmarket. Built with Docusaurus.`,
      },
      prism: {
        theme: prismThemes.github,
        darkTheme: prismThemes.dracula,
        additionalLanguages: ['solidity', 'bash', 'json', 'typescript', 'go'],
      },
      algolia: {
        // Optional: Algolia search (configure when ready)
        // appId: 'YOUR_APP_ID',
        // apiKey: 'YOUR_SEARCH_API_KEY',
        // indexName: 'nft-marketplace',
      },
    }),
};

export default config;
