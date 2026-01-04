// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console} from "forge-std/Test.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

import {Marketplace, IMarketplace} from "../src/Marketplace.sol";
import {RoyaltyEngine} from "../src/RoyaltyEngine.sol";
import {OrderValidator} from "../src/OrderValidator.sol";
import {MockERC721} from "./mocks/MockERC721.sol";
import {MockERC1155} from "./mocks/MockERC1155.sol";
import {MockERC2981} from "./mocks/MockERC2981.sol";

/**
 * @title MarketplaceTest
 * @notice Tests for the Marketplace contract (UUPS Upgradeable)
 */
contract MarketplaceTest is Test {
    // =========================================================================
    // State Variables
    // =========================================================================

    Marketplace public marketplace;
    RoyaltyEngine public royaltyEngine;
    OrderValidator public orderValidator;
    MockERC721 public mockNFT;
    MockERC1155 public mockERC1155;
    MockERC2981 public mockWithRoyalty;

    address public owner = address(this);
    address public feeRecipient = address(0xFEE);
    address public maker = address(0x1);
    address public taker = address(0x2);
    address public royaltyReceiver = address(0x3);

    uint256 public makerPrivateKey = 0x1234;
    uint256 public takerPrivateKey = 0x5678;

    // =========================================================================
    // Setup
    // =========================================================================

    function setUp() public {
        // Deploy RoyaltyEngine (implementation + proxy)
        RoyaltyEngine royaltyEngineImpl = new RoyaltyEngine();
        ERC1967Proxy royaltyEngineProxy = new ERC1967Proxy(
            address(royaltyEngineImpl),
            abi.encodeCall(RoyaltyEngine.initialize, (owner))
        );
        royaltyEngine = RoyaltyEngine(address(royaltyEngineProxy));

        // Deploy Marketplace (implementation + proxy)
        Marketplace marketplaceImpl = new Marketplace();
        ERC1967Proxy marketplaceProxy = new ERC1967Proxy(
            address(marketplaceImpl),
            abi.encodeCall(
                Marketplace.initialize,
                (address(royaltyEngine), feeRecipient, owner)
            )
        );
        marketplace = Marketplace(address(marketplaceProxy));

        // Deploy OrderValidator (implementation + proxy)
        OrderValidator orderValidatorImpl = new OrderValidator();
        ERC1967Proxy orderValidatorProxy = new ERC1967Proxy(
            address(orderValidatorImpl),
            abi.encodeCall(OrderValidator.initialize, (address(marketplace), owner))
        );
        orderValidator = OrderValidator(address(orderValidatorProxy));

        // Deploy mock NFTs
        mockNFT = new MockERC721("Mock NFT", "MNFT");
        mockERC1155 = new MockERC1155("https://api.example.com/");
        mockWithRoyalty = new MockERC2981("Royalty NFT", "RNFT", royaltyReceiver, 500); // 5%

        // Setup maker
        maker = vm.addr(makerPrivateKey);
        vm.deal(maker, 100 ether);

        // Setup taker
        taker = vm.addr(takerPrivateKey);
        vm.deal(taker, 100 ether);

        // Mint NFT to maker
        mockNFT.mint(maker, 1);

        // Approve marketplace
        vm.prank(maker);
        mockNFT.setApprovalForAll(address(marketplace), true);
    }

    // =========================================================================
    // Helper Functions
    // =========================================================================

    function _createOrder(uint256 tokenId, uint256 price)
        internal
        view
        returns (IMarketplace.Order memory)
    {
        return IMarketplace.Order({
            maker: maker,
            taker: address(0),
            collection: address(mockNFT),
            tokenId: tokenId,
            amount: 1,
            paymentToken: address(0),
            price: price,
            startTime: block.timestamp,
            endTime: block.timestamp + 1 days,
            salt: 12345,
            orderType: IMarketplace.OrderType.FIXED_PRICE,
            tokenStandard: IMarketplace.TokenStandard.ERC721
        });
    }

    function _signOrder(IMarketplace.Order memory order, uint256 privateKey)
        internal
        view
        returns (bytes memory)
    {
        bytes32 orderHash = marketplace.getOrderHash(order);
        (uint8 v, bytes32 r, bytes32 s) = vm.sign(privateKey, orderHash);
        return abi.encodePacked(r, s, v);
    }

    // =========================================================================
    // Initialization Tests
    // =========================================================================

    function test_Initialize_Success() public view {
        assertEq(address(marketplace.royaltyEngine()), address(royaltyEngine));
        assertEq(marketplace.feeRecipient(), feeRecipient);
        assertEq(marketplace.version(), "1.0.0");
    }

    function test_Initialize_RevertWhen_AlreadyInitialized() public {
        vm.expectRevert();
        marketplace.initialize(address(royaltyEngine), feeRecipient, owner);
    }

    // =========================================================================
    // Fulfill Order Tests
    // =========================================================================

    function test_FulfillOrder_Success() public {
        // Create order
        IMarketplace.Order memory order = _createOrder(1, 1 ether);
        bytes memory signature = _signOrder(order, makerPrivateKey);

        // Get initial balances
        uint256 makerBalanceBefore = maker.balance;
        uint256 feeRecipientBalanceBefore = feeRecipient.balance;

        // Fulfill order
        vm.prank(taker);
        marketplace.fulfillOrder{value: 1 ether}(order, signature);

        // Verify NFT transferred
        assertEq(mockNFT.ownerOf(1), taker);

        // Verify payment (2.5% fee)
        uint256 protocolFee = (1 ether * 250) / 10_000;
        assertEq(maker.balance, makerBalanceBefore + 1 ether - protocolFee);
        assertEq(feeRecipient.balance, feeRecipientBalanceBefore + protocolFee);
    }

    function test_FulfillOrder_WithRoyalty() public {
        // Mint NFT with royalty to maker
        mockWithRoyalty.mint(maker, 1);
        vm.prank(maker);
        mockWithRoyalty.setApprovalForAll(address(marketplace), true);

        // Create order
        IMarketplace.Order memory order = IMarketplace.Order({
            maker: maker,
            taker: address(0),
            collection: address(mockWithRoyalty),
            tokenId: 1,
            amount: 1,
            paymentToken: address(0),
            price: 1 ether,
            startTime: block.timestamp,
            endTime: block.timestamp + 1 days,
            salt: 12345,
            orderType: IMarketplace.OrderType.FIXED_PRICE,
            tokenStandard: IMarketplace.TokenStandard.ERC721
        });
        bytes memory signature = _signOrder(order, makerPrivateKey);

        // Get initial balances
        uint256 royaltyReceiverBalanceBefore = royaltyReceiver.balance;

        // Fulfill order
        vm.prank(taker);
        marketplace.fulfillOrder{value: 1 ether}(order, signature);

        // Verify royalty paid (5%)
        uint256 royaltyAmount = (1 ether * 500) / 10_000;
        assertEq(royaltyReceiver.balance, royaltyReceiverBalanceBefore + royaltyAmount);
    }

    function test_FulfillOrder_RevertWhen_Expired() public {
        // Create order
        IMarketplace.Order memory order = _createOrder(1, 1 ether);
        bytes memory signature = _signOrder(order, makerPrivateKey);

        // Warp past expiration
        vm.warp(block.timestamp + 2 days);

        // Attempt to fulfill
        vm.prank(taker);
        vm.expectRevert(IMarketplace.OrderExpired.selector);
        marketplace.fulfillOrder{value: 1 ether}(order, signature);
    }

    function test_FulfillOrder_RevertWhen_NotStarted() public {
        // Create order starting in the future
        IMarketplace.Order memory order = IMarketplace.Order({
            maker: maker,
            taker: address(0),
            collection: address(mockNFT),
            tokenId: 1,
            amount: 1,
            paymentToken: address(0),
            price: 1 ether,
            startTime: block.timestamp + 1 days,
            endTime: block.timestamp + 2 days,
            salt: 12345,
            orderType: IMarketplace.OrderType.FIXED_PRICE,
            tokenStandard: IMarketplace.TokenStandard.ERC721
        });
        bytes memory signature = _signOrder(order, makerPrivateKey);

        // Attempt to fulfill
        vm.prank(taker);
        vm.expectRevert(IMarketplace.OrderNotStarted.selector);
        marketplace.fulfillOrder{value: 1 ether}(order, signature);
    }

    function test_FulfillOrder_RevertWhen_InsufficientPayment() public {
        // Create order
        IMarketplace.Order memory order = _createOrder(1, 1 ether);
        bytes memory signature = _signOrder(order, makerPrivateKey);

        // Attempt to fulfill with insufficient payment
        vm.prank(taker);
        vm.expectRevert(IMarketplace.InsufficientPayment.selector);
        marketplace.fulfillOrder{value: 0.5 ether}(order, signature);
    }

    function test_FulfillOrder_RevertWhen_InvalidSignature() public {
        // Create order
        IMarketplace.Order memory order = _createOrder(1, 1 ether);
        // Sign with wrong key
        bytes memory signature = _signOrder(order, takerPrivateKey);

        // Attempt to fulfill
        vm.prank(taker);
        vm.expectRevert(IMarketplace.InvalidSignature.selector);
        marketplace.fulfillOrder{value: 1 ether}(order, signature);
    }

    // =========================================================================
    // Cancel Order Tests
    // =========================================================================

    function test_CancelOrder_Success() public {
        // Create order
        IMarketplace.Order memory order = _createOrder(1, 1 ether);
        bytes memory signature = _signOrder(order, makerPrivateKey);

        // Cancel order
        vm.prank(maker);
        marketplace.cancelOrder(order);

        // Attempt to fulfill should revert
        vm.prank(taker);
        vm.expectRevert(IMarketplace.OrderIsCancelled.selector);
        marketplace.fulfillOrder{value: 1 ether}(order, signature);
    }

    function test_CancelOrder_RevertWhen_NotMaker() public {
        // Create order
        IMarketplace.Order memory order = _createOrder(1, 1 ether);

        // Attempt to cancel as non-maker
        vm.prank(taker);
        vm.expectRevert(IMarketplace.InvalidSignature.selector);
        marketplace.cancelOrder(order);
    }

    // =========================================================================
    // Nonce Tests
    // =========================================================================

    function test_IncrementNonce_InvalidatesOrders() public {
        // Create order
        IMarketplace.Order memory order = _createOrder(1, 1 ether);
        bytes memory signature = _signOrder(order, makerPrivateKey);

        // Increment nonce
        vm.prank(maker);
        marketplace.incrementNonce();

        // Attempt to fulfill old order
        vm.prank(taker);
        vm.expectRevert(IMarketplace.InvalidSignature.selector);
        marketplace.fulfillOrder{value: 1 ether}(order, signature);
    }

    // =========================================================================
    // View Function Tests
    // =========================================================================

    function test_GetOrderHash() public view {
        IMarketplace.Order memory order = _createOrder(1, 1 ether);
        bytes32 hash = marketplace.getOrderHash(order);
        assertTrue(hash != bytes32(0));
    }

    function test_ValidateOrder() public view {
        IMarketplace.Order memory order = _createOrder(1, 1 ether);
        bytes memory signature = _signOrder(order, makerPrivateKey);
        assertTrue(marketplace.validateOrder(order, signature));
    }

    function test_GetNonce() public {
        assertEq(marketplace.getNonce(maker), 0);

        vm.prank(maker);
        marketplace.incrementNonce();

        assertEq(marketplace.getNonce(maker), 1);
    }

    // =========================================================================
    // Admin Function Tests
    // =========================================================================

    function test_SetFeeRecipient() public {
        address newFeeRecipient = address(0x999);
        marketplace.setFeeRecipient(newFeeRecipient);
        assertEq(marketplace.feeRecipient(), newFeeRecipient);
    }

    function test_SetFeeRecipient_RevertWhen_NotOwner() public {
        address newFeeRecipient = address(0x999);
        vm.prank(taker);
        vm.expectRevert();
        marketplace.setFeeRecipient(newFeeRecipient);
    }

    // =========================================================================
    // Upgrade Tests
    // =========================================================================

    function test_Upgrade_Success() public {
        // Deploy new implementation
        Marketplace newImpl = new Marketplace();

        // Upgrade
        marketplace.upgradeToAndCall(address(newImpl), "");

        // Verify state preserved
        assertEq(marketplace.feeRecipient(), feeRecipient);
        assertEq(marketplace.version(), "1.0.0");
    }

    function test_Upgrade_RevertWhen_NotOwner() public {
        Marketplace newImpl = new Marketplace();

        vm.prank(taker);
        vm.expectRevert();
        marketplace.upgradeToAndCall(address(newImpl), "");
    }

    // =========================================================================
    // Fuzz Tests
    // =========================================================================

    function testFuzz_FulfillOrder_VariousPrices(uint256 price) public {
        // Bound price to reasonable range
        price = bound(price, 0.001 ether, 100 ether);

        // Create order
        IMarketplace.Order memory order = _createOrder(1, price);
        bytes memory signature = _signOrder(order, makerPrivateKey);

        // Fund taker
        vm.deal(taker, price + 1 ether);

        // Fulfill order
        vm.prank(taker);
        marketplace.fulfillOrder{value: price}(order, signature);

        // Verify NFT transferred
        assertEq(mockNFT.ownerOf(1), taker);
    }
}
