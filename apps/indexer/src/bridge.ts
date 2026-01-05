import { ponder } from "@/generated";

// LayerZero EID to chain ID mapping
const eidToChainId: Record<number, number> = {
  30101: 1,      // Ethereum
  30184: 8453,   // Base
  40161: 11155111, // Sepolia
  40245: 84532,  // Base Sepolia
};

// Get chain ID from current context or default
function getChainId(context: { network: { chainId: number } }): number {
  return context.network.chainId;
}

// Handle NFTLocked events (source chain - NFT locked for bridging)
ponder.on("Bridge:NFTLocked", async ({ event, context }) => {
  const { BridgeTransfers, BridgeStats } = context.db;

  const sourceChainId = getChainId(context);
  const destChainId = eidToChainId[event.args.dstEid] || event.args.dstEid;

  // Create bridge transfer record
  await BridgeTransfers.create({
    id: event.args.guid,
    data: {
      guid: event.args.guid,
      collection: event.args.collection,
      tokenId: event.args.tokenId,
      sender: event.args.sender,
      receiver: event.args.receiver,
      sourceChainId,
      destChainId,
      transferType: "lock",
      status: "pending",
      blockNumber: event.block.number,
      blockTimestamp: event.block.timestamp,
      transactionHash: event.transaction.hash,
    },
  });

  // Update bridge stats
  const statsId = `${sourceChainId}-${destChainId}`;

  await BridgeStats.upsert({
    id: statsId,
    create: {
      sourceChainId,
      destChainId,
      totalTransfers: 1,
      totalNFTsLocked: 1,
      totalNFTsUnlocked: 0,
      lastTransferAt: event.block.timestamp,
    },
    update: ({ current }) => ({
      totalTransfers: current.totalTransfers + 1,
      totalNFTsLocked: current.totalNFTsLocked + 1,
      lastTransferAt: event.block.timestamp,
    }),
  });
});

// Handle NFTReceived events (destination chain - wrapped NFT minted)
ponder.on("Bridge:NFTReceived", async ({ event, context }) => {
  const { BridgeTransfers, BridgeStats } = context.db;

  const destChainId = getChainId(context);
  const sourceChainId = eidToChainId[event.args.srcEid] || event.args.srcEid;

  // Create bridge transfer record for receive (mint)
  await BridgeTransfers.create({
    id: `${event.args.guid}-receive`,
    data: {
      guid: event.args.guid,
      collection: event.args.wrappedCollection,
      tokenId: event.args.tokenId,
      sender: event.args.receiver, // Receiver is also the "sender" in destination context
      receiver: event.args.receiver,
      sourceChainId,
      destChainId,
      transferType: "mint",
      status: "completed",
      blockNumber: event.block.number,
      blockTimestamp: event.block.timestamp,
      transactionHash: event.transaction.hash,
    },
  });

  // Try to update the original lock transfer to completed
  try {
    await BridgeTransfers.update({
      id: event.args.guid,
      data: {
        status: "completed",
      },
    });
  } catch {
    // Original lock record might be on different chain, not indexed yet
  }
});

// Handle NFTBurned events (destination chain - wrapped NFT burned for bridging back)
ponder.on("Bridge:NFTBurned", async ({ event, context }) => {
  const { BridgeTransfers, BridgeStats } = context.db;

  const sourceChainId = getChainId(context);
  const destChainId = eidToChainId[event.args.dstEid] || event.args.dstEid;

  // Create bridge transfer record for burn
  await BridgeTransfers.create({
    id: event.args.guid,
    data: {
      guid: event.args.guid,
      collection: event.args.wrappedCollection,
      tokenId: event.args.tokenId,
      sender: event.args.sender,
      receiver: event.args.sender, // Will be updated when unlocked
      sourceChainId,
      destChainId,
      transferType: "burn",
      status: "pending",
      blockNumber: event.block.number,
      blockTimestamp: event.block.timestamp,
      transactionHash: event.transaction.hash,
    },
  });

  // Update bridge stats (this is a return transfer)
  const statsId = `${destChainId}-${sourceChainId}`; // Reverse direction

  await BridgeStats.upsert({
    id: statsId,
    create: {
      sourceChainId: destChainId,
      destChainId: sourceChainId,
      totalTransfers: 1,
      totalNFTsLocked: 0,
      totalNFTsUnlocked: 0,
      lastTransferAt: event.block.timestamp,
    },
    update: ({ current }) => ({
      totalTransfers: current.totalTransfers + 1,
      lastTransferAt: event.block.timestamp,
    }),
  });
});

// Handle NFTUnlocked events (source chain - original NFT unlocked after bridging back)
ponder.on("Bridge:NFTUnlocked", async ({ event, context }) => {
  const { BridgeTransfers, BridgeStats } = context.db;

  const destChainId = getChainId(context);

  // Create bridge transfer record for unlock
  await BridgeTransfers.create({
    id: `${event.args.guid}-unlock`,
    data: {
      guid: event.args.guid,
      collection: event.args.collection,
      tokenId: event.args.tokenId,
      sender: event.args.receiver,
      receiver: event.args.receiver,
      sourceChainId: 0, // Unknown source chain in this context
      destChainId,
      transferType: "unlock",
      status: "completed",
      blockNumber: event.block.number,
      blockTimestamp: event.block.timestamp,
      transactionHash: event.transaction.hash,
    },
  });

  // Update stats
  // Find the most recent stats entry where this chain is the destination
  // and increment unlock count
  const allStatsEntries = await BridgeStats.findMany({
    where: { destChainId: { equals: destChainId } },
  });

  for (const stats of allStatsEntries.items) {
    await BridgeStats.update({
      id: stats.id,
      data: ({ current }) => ({
        totalNFTsUnlocked: current.totalNFTsUnlocked + 1,
      }),
    });
    break; // Only update one entry
  }
});
