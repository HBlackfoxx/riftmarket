---
sidebar_position: 1
---

# Quickstart

Get started with the Riftmarket API in under 5 minutes.

## 1. Get Your API Key (Optional)

For read-only operations, no API key is required. For higher rate limits or write operations, [sign up for an API key](https://riftmarket.xyz/developers).

## 2. Make Your First Request

Fetch trending collections:

```bash
curl https://api.riftmarket.xyz/v1/collections?sort=volume_24h&limit=10
```

Response:

```json
{
  "collections": [
    {
      "address": "0x...",
      "chainId": 1,
      "name": "Cool Cats",
      "floorPrice": "1.5",
      "volume24h": "150.5",
      "totalSupply": 9999
    }
  ],
  "pagination": {
    "total": 1000,
    "page": 1,
    "limit": 10
  }
}
```

## 3. Install the SDK

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';

<Tabs>
<TabItem value="js" label="JavaScript">

```bash
npm install @riftmarket/sdk
```

```typescript
import { MarketplaceSDK } from '@riftmarket/sdk';

const sdk = new MarketplaceSDK({
  chainId: 1, // Ethereum mainnet
});

// Fetch a collection
const collection = await sdk.collections.get('0x...');
console.log(collection.floorPrice);
```

</TabItem>
<TabItem value="python" label="Python">

```bash
pip install riftmarket-sdk
```

```python
from riftmarket import MarketplaceSDK

sdk = MarketplaceSDK(chain_id=1)

# Fetch a collection
collection = sdk.collections.get("0x...")
print(collection.floor_price)
```

</TabItem>
<TabItem value="go" label="Go">

```bash
go get github.com/yourorg/nft-marketplace/sdk/go
```

```go
import "github.com/yourorg/nft-marketplace/sdk/go"

client := marketplace.NewClient(marketplace.Config{
    ChainID: 1,
})

collection, err := client.Collections.Get("0x...")
fmt.Println(collection.FloorPrice)
```

</TabItem>
</Tabs>

## 4. Subscribe to Real-time Updates

Connect to WebSocket for live data:

```typescript
import { MarketplaceSDK } from '@riftmarket/sdk';

const sdk = new MarketplaceSDK();

// Subscribe to new listings
sdk.subscribe('listing:created', (listing) => {
  console.log('New listing:', listing);
});

// Subscribe to sales
sdk.subscribe('sale', (sale) => {
  console.log('Sale:', sale);
});

// Subscribe to floor price updates for a collection
sdk.subscribe('floor:updated', { collection: '0x...' }, (data) => {
  console.log('New floor:', data.floorPrice);
});
```

## 5. Create a Listing (Authenticated)

```typescript
import { MarketplaceSDK } from '@riftmarket/sdk';
import { useWalletClient } from 'wagmi';

const sdk = new MarketplaceSDK();
const walletClient = useWalletClient();

// Connect wallet
await sdk.connect(walletClient);

// Create listing
const listing = await sdk.listings.create({
  collection: '0x...',
  tokenId: '1',
  price: '1.5', // ETH
  expiry: Math.floor(Date.now() / 1000) + 86400 * 7, // 7 days
});

console.log('Listing created:', listing.orderHash);
```

## Next Steps

- [Authentication](/docs/getting-started/authentication) - Learn about SIWE and API keys
- [API Reference](/docs/api-reference/overview) - Complete endpoint documentation
- [Guides](/docs/guides/list-nft) - Step-by-step tutorials
