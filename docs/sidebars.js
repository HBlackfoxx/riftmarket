/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  docsSidebar: [
    'intro',
    {
      type: 'category',
      label: 'Getting Started',
      items: [
        'getting-started/quickstart',
        'getting-started/authentication',
        'getting-started/making-requests',
      ],
    },
    {
      type: 'category',
      label: 'API Reference',
      items: [
        'api-reference/overview',
        'api-reference/collections',
        'api-reference/tokens',
        'api-reference/listings',
        'api-reference/offers',
        'api-reference/events',
      ],
    },
    {
      type: 'category',
      label: 'SDK',
      items: [
        'sdk/javascript',
        'sdk/python',
        'sdk/go',
      ],
    },
    {
      type: 'category',
      label: 'Webhooks',
      items: [
        'webhooks/setup',
        'webhooks/events',
      ],
    },
    {
      type: 'category',
      label: 'Guides',
      items: [
        'guides/list-nft',
        'guides/buy-nft',
        'guides/create-offer',
        'guides/cross-chain-transfer',
      ],
    },
    {
      type: 'category',
      label: 'Smart Contracts',
      items: [
        'smart-contracts/overview',
        'smart-contracts/marketplace',
        'smart-contracts/addresses',
      ],
    },
  ],
};

export default sidebars;
