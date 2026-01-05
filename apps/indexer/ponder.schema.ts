import { createSchema } from "@ponder/core";

export default createSchema((p) => ({
  // Fulfilled orders (sales)
  sales: p.createTable({
    id: p.string(), // orderHash
    orderHash: p.hex(),
    maker: p.hex(),
    taker: p.hex(),
    collection: p.hex(),
    tokenId: p.bigint(),
    amount: p.bigint(),
    price: p.bigint(),
    paymentToken: p.hex(),
    blockNumber: p.bigint(),
    blockTimestamp: p.bigint(),
    transactionHash: p.hex(),
  }),

  // Cancelled orders
  cancellations: p.createTable({
    id: p.string(), // orderHash
    orderHash: p.hex(),
    maker: p.hex(),
    blockNumber: p.bigint(),
    blockTimestamp: p.bigint(),
    transactionHash: p.hex(),
  }),

  // Royalty payments
  royalties: p.createTable({
    id: p.string(), // txHash-logIndex
    collection: p.hex(),
    tokenId: p.bigint(),
    receiver: p.hex(),
    amount: p.bigint(),
    blockNumber: p.bigint(),
    blockTimestamp: p.bigint(),
    transactionHash: p.hex(),
  }),

  // Collection stats (aggregated)
  collectionStats: p.createTable({
    id: p.string(), // collection address
    collection: p.hex(),
    totalVolume: p.bigint(),
    totalSales: p.int(),
    totalRoyalties: p.bigint(),
    lastSaleAt: p.bigint().optional(),
    lastSalePrice: p.bigint().optional(),
  }),

  // Bridge transfers - tracks cross-chain NFT movements
  bridgeTransfers: p.createTable({
    id: p.string(), // guid (LayerZero message ID)
    guid: p.hex(),
    collection: p.hex(), // Original or wrapped collection
    tokenId: p.bigint(),
    sender: p.hex(),
    receiver: p.hex(),
    sourceChainId: p.int(), // Chain where transfer initiated
    destChainId: p.int(), // Destination chain (LayerZero EID)
    transferType: p.string(), // 'lock' | 'unlock' | 'mint' | 'burn'
    status: p.string(), // 'pending' | 'completed'
    blockNumber: p.bigint(),
    blockTimestamp: p.bigint(),
    transactionHash: p.hex(),
  }),

  // Bridge stats per chain pair
  bridgeStats: p.createTable({
    id: p.string(), // sourceChainId-destChainId
    sourceChainId: p.int(),
    destChainId: p.int(),
    totalTransfers: p.int(),
    totalNFTsLocked: p.int(),
    totalNFTsUnlocked: p.int(),
    lastTransferAt: p.bigint().optional(),
  }),
}));
