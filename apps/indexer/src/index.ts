import { ponder } from "@/generated";

// Import bridge event handlers
import "./bridge";

// Handle OrderFulfilled events (sales)
ponder.on("Marketplace:OrderFulfilled", async ({ event, context }) => {
  const { Sales, CollectionStats } = context.db;

  // Insert sale record
  await Sales.create({
    id: event.args.orderHash,
    data: {
      orderHash: event.args.orderHash,
      maker: event.args.maker,
      taker: event.args.taker,
      collection: event.args.collection,
      tokenId: event.args.tokenId,
      amount: event.args.amount,
      price: event.args.price,
      paymentToken: event.args.paymentToken,
      blockNumber: event.block.number,
      blockTimestamp: event.block.timestamp,
      transactionHash: event.transaction.hash,
    },
  });

  // Update collection stats
  const collectionId = event.args.collection.toLowerCase();

  await CollectionStats.upsert({
    id: collectionId,
    create: {
      collection: event.args.collection,
      totalVolume: event.args.price,
      totalSales: 1,
      totalRoyalties: 0n,
      lastSaleAt: event.block.timestamp,
      lastSalePrice: event.args.price,
    },
    update: ({ current }) => ({
      totalVolume: current.totalVolume + event.args.price,
      totalSales: current.totalSales + 1,
      lastSaleAt: event.block.timestamp,
      lastSalePrice: event.args.price,
    }),
  });
});

// Handle OrderCancelled events
ponder.on("Marketplace:OrderCancelled", async ({ event, context }) => {
  const { Cancellations } = context.db;

  await Cancellations.create({
    id: event.args.orderHash,
    data: {
      orderHash: event.args.orderHash,
      maker: event.args.maker,
      blockNumber: event.block.number,
      blockTimestamp: event.block.timestamp,
      transactionHash: event.transaction.hash,
    },
  });
});

// Handle RoyaltyPaid events
ponder.on("Marketplace:RoyaltyPaid", async ({ event, context }) => {
  const { Royalties, CollectionStats } = context.db;

  const id = `${event.transaction.hash}-${event.log.logIndex}`;

  await Royalties.create({
    id,
    data: {
      collection: event.args.collection,
      tokenId: event.args.tokenId,
      receiver: event.args.receiver,
      amount: event.args.amount,
      blockNumber: event.block.number,
      blockTimestamp: event.block.timestamp,
      transactionHash: event.transaction.hash,
    },
  });

  // Update collection royalty stats
  const collectionId = event.args.collection.toLowerCase();

  await CollectionStats.upsert({
    id: collectionId,
    create: {
      collection: event.args.collection,
      totalVolume: 0n,
      totalSales: 0,
      totalRoyalties: event.args.amount,
    },
    update: ({ current }) => ({
      totalRoyalties: current.totalRoyalties + event.args.amount,
    }),
  });
});
