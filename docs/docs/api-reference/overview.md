---
sidebar_position: 1
---

# API Overview

The NFT Marketplace API is a GraphQL and REST API for querying NFT data and executing trades.

## Base URL

```
https://api.yourmarketplace.xyz
```

## Endpoints

| Type | Endpoint | Description |
|------|----------|-------------|
| GraphQL | `/graphql` | Primary API (recommended) |
| REST | `/v1/*` | REST endpoints |
| WebSocket | `/ws` | Real-time subscriptions |

## GraphQL API

We recommend using the GraphQL API for most use cases. It provides:

- Flexible queries (request only the data you need)
- Type safety
- Real-time subscriptions
- Single endpoint

### Endpoint

```
POST https://api.yourmarketplace.xyz/graphql
```

### Example Query

```graphql
query GetCollection($address: String!, $chainId: Int!) {
  collection(address: $address, chainId: $chainId) {
    name
    floorPrice
    volume24h
    tokens(first: 10) {
      tokenId
      owner
      listing {
        price
      }
    }
  }
}
```

### GraphQL Playground

Interactive playground available at:

```
https://api.yourmarketplace.xyz/graphql
```

## REST API

For simple integrations, use the REST API.

### Collections

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/v1/collections` | List collections |
| GET | `/v1/collections/:chainId/:address` | Get collection |
| GET | `/v1/collections/:chainId/:address/tokens` | Get collection tokens |
| GET | `/v1/collections/:chainId/:address/stats` | Get collection stats |

### Tokens

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/v1/tokens` | List tokens |
| GET | `/v1/tokens/:chainId/:address/:tokenId` | Get token |
| GET | `/v1/tokens/:chainId/:address/:tokenId/listings` | Get token listings |
| GET | `/v1/tokens/:chainId/:address/:tokenId/offers` | Get token offers |

### Listings

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/v1/listings` | List active listings |
| POST | `/v1/listings` | Create listing |
| DELETE | `/v1/listings/:orderHash` | Cancel listing |

### Offers

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/v1/offers` | List active offers |
| POST | `/v1/offers` | Create offer |
| POST | `/v1/offers/:orderHash/accept` | Accept offer |
| DELETE | `/v1/offers/:orderHash` | Cancel offer |

## Request Format

### Headers

```
Content-Type: application/json
Authorization: Bearer <token>  (for authenticated requests)
```

### Query Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `chainId` | number | Filter by chain (1, 8453, 42161, 10, 137) |
| `limit` | number | Results per page (default: 20, max: 100) |
| `offset` | number | Pagination offset |
| `sort` | string | Sort field |
| `order` | string | Sort order (asc, desc) |

## Response Format

All responses follow this structure:

```json
{
  "data": { ... },
  "pagination": {
    "total": 1000,
    "limit": 20,
    "offset": 0
  }
}
```

### Error Response

```json
{
  "error": {
    "code": "INVALID_SIGNATURE",
    "message": "The provided signature is invalid",
    "details": { ... }
  }
}
```

## Error Codes

| Code | HTTP Status | Description |
|------|-------------|-------------|
| `INVALID_SIGNATURE` | 400 | EIP-712 signature is invalid |
| `ORDER_EXPIRED` | 400 | Order has expired |
| `ORDER_NOT_FOUND` | 404 | Order does not exist |
| `INSUFFICIENT_BALANCE` | 400 | Not enough ETH/tokens |
| `NOT_OWNER` | 403 | User doesn't own the NFT |
| `RATE_LIMITED` | 429 | Too many requests |

## Rate Limits

| Tier | Requests/min | Burst |
|------|--------------|-------|
| Free | 60 | 10 |
| Pro | 600 | 100 |
| Enterprise | Unlimited | - |

Rate limit headers:

```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 45
X-RateLimit-Reset: 1640000000
```

## Pagination

Use `limit` and `offset` for pagination:

```bash
# First page
GET /v1/collections?limit=20&offset=0

# Second page
GET /v1/collections?limit=20&offset=20
```

Or use cursor-based pagination with GraphQL:

```graphql
query {
  collections(first: 20, after: "cursor123") {
    edges {
      node { ... }
      cursor
    }
    pageInfo {
      hasNextPage
      endCursor
    }
  }
}
```

## Supported Chains

| Chain | Chain ID | Status |
|-------|----------|--------|
| Ethereum | 1 | ✅ Live |
| Base | 8453 | ✅ Live |
| Arbitrum | 42161 | ✅ Live |
| Optimism | 10 | ✅ Live |
| Polygon | 137 | ✅ Live |
