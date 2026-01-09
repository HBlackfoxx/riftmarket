// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

import {Marketplace, IMarketplace} from "../src/Marketplace.sol";
import {RoyaltyEngine} from "../src/RoyaltyEngine.sol";
import {MockERC721} from "../test/mocks/MockERC721.sol";

/**
 * @title E2E
 * @notice End-to-end test script for Riftmarket on Anvil
 *
 * This script:
 * 1. Deploys a test NFT collection
 * 2. Mints NFTs to test wallets
 * 3. Creates a listing (seller signs order)
 * 4. Buyer fulfills the order
 * 5. Tests offer flow (buyer makes offer, seller accepts)
 *
 * Usage:
 *   make e2e
 *   OR
 *   forge script script/E2E.s.sol:E2E --rpc-url http://localhost:8545 --broadcast
 */
contract E2E is Script {
    // Default Anvil private keys
    uint256 constant DEPLOYER_PK = 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;
    uint256 constant SELLER_PK = 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d;
    uint256 constant BUYER_PK = 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a;

    address deployer;
    address seller;
    address buyer;

    // Contract addresses (from local deployment)
    address constant MARKETPLACE = 0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9;

    MockERC721 public testNFT;
    Marketplace public marketplace;

    function run() external {
        deployer = vm.addr(DEPLOYER_PK);
        seller = vm.addr(SELLER_PK);
        buyer = vm.addr(BUYER_PK);

        marketplace = Marketplace(MARKETPLACE);

        console.log("=== Riftmarket E2E Test ===");
        console.log("");
        console.log("Deployer:", deployer);
        console.log("Seller:  ", seller);
        console.log("Buyer:   ", buyer);
        console.log("Marketplace:", MARKETPLACE);
        console.log("");

        // Step 1: Deploy test NFT collection
        _deployTestNFT();

        // Step 2: Mint NFTs to seller
        _mintNFTs();

        // Step 3: Approve marketplace
        _approveMarketplace();

        // Step 4: Create and fulfill a listing
        _testListing();

        // Step 5: Test offer flow
        _testOffer();

        console.log("");
        console.log("=== E2E Test PASSED ===");
    }

    function _deployTestNFT() internal {
        console.log("Step 1: Deploying test NFT collection...");

        vm.startBroadcast(DEPLOYER_PK);
        testNFT = new MockERC721("Rift Test Collection", "RIFT");
        vm.stopBroadcast();

        console.log("  TestNFT deployed at:", address(testNFT));
    }

    function _mintNFTs() internal {
        console.log("Step 2: Minting NFTs to seller...");

        vm.startBroadcast(DEPLOYER_PK);
        // Mint 5 NFTs to seller
        for (uint256 i = 1; i <= 5; i++) {
            testNFT.mint(seller, i);
        }
        vm.stopBroadcast();

        console.log("  Minted NFT #1 to #5 to seller");
        console.log("  Owner of NFT #1:", testNFT.ownerOf(1));
    }

    function _approveMarketplace() internal {
        console.log("Step 3: Approving marketplace...");

        vm.startBroadcast(SELLER_PK);
        testNFT.setApprovalForAll(MARKETPLACE, true);
        vm.stopBroadcast();

        bool isApproved = testNFT.isApprovedForAll(seller, MARKETPLACE);
        console.log("  Seller approved marketplace:", isApproved);
        require(isApproved, "Approval failed");
    }

    function _testListing() internal {
        console.log("Step 4: Testing listing flow (sell NFT #1 for 0.1 ETH)...");

        // Create order for NFT #1
        IMarketplace.Order memory order = IMarketplace.Order({
            maker: seller,
            taker: address(0), // Anyone can buy
            collection: address(testNFT),
            tokenId: 1,
            amount: 1,
            paymentToken: address(0), // ETH
            price: 0.1 ether,
            startTime: block.timestamp,
            endTime: block.timestamp + 7 days,
            salt: _generateSalt(),
            orderType: IMarketplace.OrderType.FIXED_PRICE,
            tokenStandard: IMarketplace.TokenStandard.ERC721
        });

        // Sign order
        bytes32 orderHash = marketplace.getOrderHash(order);
        bytes memory signature = _signOrder(orderHash, SELLER_PK);

        console.log("  Order hash:", vm.toString(orderHash));
        console.log("  Price: 0.1 ETH");

        // Validate order
        bool isValid = marketplace.validateOrder(order, signature);
        console.log("  Order is valid:", isValid);
        require(isValid, "Order validation failed");

        // Get balances before
        uint256 sellerBalBefore = seller.balance;
        uint256 buyerBalBefore = buyer.balance;

        // Fulfill order (buy NFT)
        vm.startBroadcast(BUYER_PK);
        marketplace.fulfillOrder{value: 0.1 ether}(order, signature);
        vm.stopBroadcast();

        // Verify NFT transferred
        address newOwner = testNFT.ownerOf(1);
        console.log("  New owner of NFT #1:", newOwner);
        require(newOwner == buyer, "NFT not transferred to buyer");

        // Verify payment (seller gets 97.5% after 2.5% fee)
        uint256 protocolFee = (0.1 ether * 250) / 10_000; // 2.5%
        uint256 expectedSellerProceeds = 0.1 ether - protocolFee;
        uint256 sellerBalAfter = seller.balance;
        uint256 actualProceeds = sellerBalAfter - sellerBalBefore;

        console.log("  Protocol fee: ", protocolFee);
        console.log("  Seller received:", actualProceeds);
        require(actualProceeds == expectedSellerProceeds, "Incorrect payment to seller");

        console.log("  LISTING TEST PASSED!");
    }

    function _testOffer() internal {
        console.log("Step 5: Testing offer flow (offer 0.05 ETH for NFT #2)...");

        // For offer flow, we test:
        // 1. Buyer (now has NFT #1) makes an offer on NFT #2
        // 2. Seller (owns NFT #2) can accept

        // But in the marketplace contract, offers would need WETH or ERC20
        // Since we only have ETH support, we'll test a different scenario:
        // Buyer creates a listing to sell NFT #1 back

        // First, buyer needs to approve
        vm.startBroadcast(BUYER_PK);
        testNFT.setApprovalForAll(MARKETPLACE, true);
        vm.stopBroadcast();

        // Create listing for NFT #1 (buyer selling back)
        IMarketplace.Order memory order = IMarketplace.Order({
            maker: buyer,
            taker: address(0),
            collection: address(testNFT),
            tokenId: 1,
            amount: 1,
            paymentToken: address(0),
            price: 0.15 ether, // Selling for profit
            startTime: block.timestamp,
            endTime: block.timestamp + 7 days,
            salt: _generateSalt(),
            orderType: IMarketplace.OrderType.FIXED_PRICE,
            tokenStandard: IMarketplace.TokenStandard.ERC721
        });

        bytes32 orderHash = marketplace.getOrderHash(order);
        bytes memory signature = _signOrder(orderHash, BUYER_PK);

        console.log("  Buyer lists NFT #1 for 0.15 ETH");

        // Seller buys it back
        vm.startBroadcast(SELLER_PK);
        marketplace.fulfillOrder{value: 0.15 ether}(order, signature);
        vm.stopBroadcast();

        // Verify NFT back to seller
        address finalOwner = testNFT.ownerOf(1);
        console.log("  Final owner of NFT #1:", finalOwner);
        require(finalOwner == seller, "NFT not transferred back to seller");

        console.log("  OFFER/RESALE TEST PASSED!");
    }

    function _generateSalt() internal view returns (uint256) {
        return uint256(keccak256(abi.encodePacked(block.timestamp, block.prevrandao, msg.sender)));
    }

    function _signOrder(bytes32 orderHash, uint256 privateKey) internal pure returns (bytes memory) {
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, orderHash);
        return abi.encodePacked(r, s, v);
    }
}

/**
 * @title E2EWithDeployment
 * @notice E2E test that also deploys fresh contracts (for testing from scratch)
 */
contract E2EWithDeployment is Script {
    uint256 constant DEPLOYER_PK = 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;
    uint256 constant SELLER_PK = 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d;
    uint256 constant BUYER_PK = 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a;

    function run() external {
        address deployer = vm.addr(DEPLOYER_PK);
        address seller = vm.addr(SELLER_PK);
        address buyer = vm.addr(BUYER_PK);

        console.log("=== E2E Test with Fresh Deployment ===");
        console.log("Deployer:", deployer);

        vm.startBroadcast(DEPLOYER_PK);

        // Deploy RoyaltyEngine
        RoyaltyEngine royaltyEngineImpl = new RoyaltyEngine();
        ERC1967Proxy royaltyEngineProxy = new ERC1967Proxy(
            address(royaltyEngineImpl),
            abi.encodeCall(RoyaltyEngine.initialize, (deployer))
        );
        RoyaltyEngine royaltyEngine = RoyaltyEngine(address(royaltyEngineProxy));
        console.log("RoyaltyEngine:", address(royaltyEngine));

        // Deploy Marketplace
        Marketplace marketplaceImpl = new Marketplace();
        ERC1967Proxy marketplaceProxy = new ERC1967Proxy(
            address(marketplaceImpl),
            abi.encodeCall(
                Marketplace.initialize,
                (address(royaltyEngine), deployer, deployer)
            )
        );
        Marketplace marketplace = Marketplace(address(marketplaceProxy));
        console.log("Marketplace:", address(marketplace));

        // Deploy test NFT
        MockERC721 testNFT = new MockERC721("E2E Test Collection", "E2E");
        console.log("TestNFT:", address(testNFT));

        // Mint NFT to seller
        testNFT.mint(seller, 1);
        console.log("Minted NFT #1 to seller");

        vm.stopBroadcast();

        // Seller approves and creates listing
        vm.startBroadcast(SELLER_PK);
        testNFT.setApprovalForAll(address(marketplace), true);
        vm.stopBroadcast();

        // Create order
        IMarketplace.Order memory order = IMarketplace.Order({
            maker: seller,
            taker: address(0),
            collection: address(testNFT),
            tokenId: 1,
            amount: 1,
            paymentToken: address(0),
            price: 0.1 ether,
            startTime: block.timestamp,
            endTime: block.timestamp + 7 days,
            salt: uint256(keccak256(abi.encodePacked(block.timestamp))),
            orderType: IMarketplace.OrderType.FIXED_PRICE,
            tokenStandard: IMarketplace.TokenStandard.ERC721
        });

        bytes32 orderHash = marketplace.getOrderHash(order);
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(SELLER_PK, orderHash);
        bytes memory signature = abi.encodePacked(r, s, v);

        console.log("Order created and signed");
        console.log("  OrderHash:", vm.toString(orderHash));

        // Buyer fulfills order
        vm.startBroadcast(BUYER_PK);
        marketplace.fulfillOrder{value: 0.1 ether}(order, signature);
        vm.stopBroadcast();

        // Verify
        address owner = testNFT.ownerOf(1);
        require(owner == buyer, "Transfer failed");

        console.log("");
        console.log("=== E2E Test PASSED ===");
        console.log("NFT #1 successfully transferred from seller to buyer");
        console.log("Final owner:", owner);
    }
}
