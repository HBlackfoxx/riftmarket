---
sidebar_position: 1
slug: /
---

# Introduction

Welcome to the Riftmarket documentation. This guide will help you integrate with our cross-chain NFT marketplace API.

## What is Riftmarket?

Riftmarket is an open-source, cross-chain NFT trading platform that supports:

- **Multiple chains**: Ethereum, Base, Arbitrum, Optimism, Polygon
- **Cross-chain transfers**: Move NFTs between chains using LayerZero
- **Advanced trading**: Fixed price, auctions, collection offers
- **Real-time updates**: WebSocket subscriptions for live data

## Quick Links

| Resource | Description |
|----------|-------------|
| [Quickstart](/docs/getting-started/quickstart) | Get started in 5 minutes |
| [API Reference](/docs/api-reference/overview) | Complete API documentation |
| [JavaScript SDK](/docs/sdk/javascript) | NPM package for easy integration |
| [Smart Contracts](/docs/smart-contracts/overview) | Contract addresses and ABIs |

## Base URL

```
https://api.riftmarket.xyz
```

## Authentication

Most read endpoints are public. Write operations require authentication via Sign-In with Ethereum (SIWE).

```bash
# Public endpoint (no auth required)
curl https://api.riftmarket.xyz/v1/collections

# Authenticated endpoint
curl -H "Authorization: Bearer YOUR_TOKEN" \
  https://api.riftmarket.xyz/v1/listings
```

## Rate Limits

| Tier | Requests/min | WebSocket connections |
|------|--------------|----------------------|
| Free | 60 | 5 |
| Pro | 600 | 50 |
| Enterprise | Unlimited | Unlimited |

## Support

- **Discord**: [Join our server](https://discord.gg/riftmarket)
- **GitHub Issues**: [Report bugs](https://github.com/yourorg/nft-marketplace/issues)
- **Email**: support@riftmarket.xyz

## Open Source

This marketplace is fully open-source. Want to run your own instance?

- [GitHub Repository](https://github.com/yourorg/nft-marketplace)
- [Self-hosting Guide](/docs/guides/self-hosting)
