// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console} from "forge-std/Test.sol";
import {ONFTBridge, IONFTBridge} from "../../src/bridge/ONFTBridge.sol";
import {WrappedNFT} from "../../src/bridge/WrappedNFT.sol";
import {BridgeRegistry} from "../../src/bridge/BridgeRegistry.sol";
import {MockERC721} from "../mocks/MockERC721.sol";
import {MockLZEndpoint} from "../mocks/MockLZEndpoint.sol";
import {MessagingFee} from "@layerzerolabs/lz-evm-protocol-v2/contracts/interfaces/ILayerZeroEndpointV2.sol";

/**
 * @title ONFTBridgeTest
 * @notice Tests for the ONFTBridge contract
 */
contract ONFTBridgeTest is Test {
    // =========================================================================
    // State Variables
    // =========================================================================

    // Source chain (simulated Ethereum)
    MockLZEndpoint public srcEndpoint;
    ONFTBridge public srcBridge;
    BridgeRegistry public srcRegistry;
    MockERC721 public originalNFT;

    // Destination chain (simulated Base)
    MockLZEndpoint public dstEndpoint;
    ONFTBridge public dstBridge;
    BridgeRegistry public dstRegistry;
    WrappedNFT public wrappedNFT;

    // Chain IDs
    uint32 public constant SRC_EID = 30101; // Ethereum
    uint32 public constant DST_EID = 30184; // Base

    // Actors
    address public owner = address(this);
    address public user = address(0x1);
    address public receiver = address(0x2);

    // Token data
    uint256 public tokenId = 1;

    // =========================================================================
    // Setup
    // =========================================================================

    function setUp() public {
        // Fund user
        vm.deal(user, 100 ether);
        vm.deal(receiver, 100 ether);

        // Deploy source chain contracts
        srcEndpoint = new MockLZEndpoint(SRC_EID);
        srcRegistry = new BridgeRegistry(owner);
        srcBridge = new ONFTBridge(
            address(srcEndpoint),
            owner,
            address(srcRegistry),
            SRC_EID
        );
        originalNFT = new MockERC721("Original NFT", "ONFT");

        // Deploy destination chain contracts
        dstEndpoint = new MockLZEndpoint(DST_EID);
        dstRegistry = new BridgeRegistry(owner);
        dstBridge = new ONFTBridge(
            address(dstEndpoint),
            owner,
            address(dstRegistry),
            DST_EID
        );
        wrappedNFT = new WrappedNFT(
            address(dstBridge),
            "Wrapped Original NFT",
            "wONFT",
            owner
        );

        // Register collection mappings
        // On source: register original collection can be bridged to destination
        srcRegistry.registerCollection(address(originalNFT), DST_EID, address(wrappedNFT));

        // On destination: register wrapped collection maps to original
        dstRegistry.registerCollection(address(originalNFT), SRC_EID, address(wrappedNFT));

        // Configure peers (trust each bridge on the other chain)
        srcBridge.setPeer(DST_EID, bytes32(uint256(uint160(address(dstBridge)))));
        dstBridge.setPeer(SRC_EID, bytes32(uint256(uint160(address(srcBridge)))));

        // Mint NFT to user
        originalNFT.mint(user, tokenId);
    }

    // =========================================================================
    // Bridge Tests
    // =========================================================================

    function test_Bridge_Success() public {
        // Setup
        vm.startPrank(user);
        originalNFT.setApprovalForAll(address(srcBridge), true);

        // Build bridge params
        IONFTBridge.BridgeParams memory params = IONFTBridge.BridgeParams({
            dstEid: DST_EID,
            collection: address(originalNFT),
            tokenId: tokenId,
            receiver: receiver,
            options: ""
        });

        // Get exact fee estimate (OApp requires exact match)
        (uint256 nativeFee,) = srcBridge.estimateFee(params);

        // Execute bridge with exact fee
        bytes32 guid = srcBridge.bridge{value: nativeFee}(params);
        vm.stopPrank();

        // Verify
        assertNotEq(guid, bytes32(0), "GUID should be generated");
        assertEq(originalNFT.ownerOf(tokenId), address(srcBridge), "NFT should be locked in bridge");
        assertTrue(srcBridge.isLocked(address(originalNFT), tokenId), "isLocked should be true");
        assertEq(srcBridge.originalOwner(address(originalNFT), tokenId), user, "Original owner should be set");
    }

    function test_Bridge_RevertNotOwner() public {
        // Setup - user2 tries to bridge user's NFT
        address user2 = address(0x3);
        vm.deal(user2, 1 ether);

        vm.startPrank(user2);

        IONFTBridge.BridgeParams memory params = IONFTBridge.BridgeParams({
            dstEid: DST_EID,
            collection: address(originalNFT),
            tokenId: tokenId,
            receiver: receiver,
            options: ""
        });

        vm.expectRevert(IONFTBridge.NotTokenOwner.selector);
        srcBridge.bridge{value: 0.1 ether}(params);
        vm.stopPrank();
    }

    function test_Bridge_RevertNotApproved() public {
        // Setup - don't approve
        vm.startPrank(user);

        IONFTBridge.BridgeParams memory params = IONFTBridge.BridgeParams({
            dstEid: DST_EID,
            collection: address(originalNFT),
            tokenId: tokenId,
            receiver: receiver,
            options: ""
        });

        vm.expectRevert(IONFTBridge.NotApproved.selector);
        srcBridge.bridge{value: 0.1 ether}(params);
        vm.stopPrank();
    }

    function test_Bridge_RevertInvalidCollection() public {
        vm.startPrank(user);

        IONFTBridge.BridgeParams memory params = IONFTBridge.BridgeParams({
            dstEid: DST_EID,
            collection: address(0),
            tokenId: tokenId,
            receiver: receiver,
            options: ""
        });

        vm.expectRevert(IONFTBridge.InvalidCollection.selector);
        srcBridge.bridge{value: 0.1 ether}(params);
        vm.stopPrank();
    }

    function test_Bridge_RevertInvalidDestination() public {
        vm.startPrank(user);
        originalNFT.setApprovalForAll(address(srcBridge), true);

        IONFTBridge.BridgeParams memory params = IONFTBridge.BridgeParams({
            dstEid: DST_EID,
            collection: address(originalNFT),
            tokenId: tokenId,
            receiver: address(0),
            options: ""
        });

        vm.expectRevert(IONFTBridge.InvalidDestination.selector);
        srcBridge.bridge{value: 0.1 ether}(params);
        vm.stopPrank();
    }

    function test_Bridge_RevertBridgeNotSupported() public {
        // Create unregistered NFT
        MockERC721 unregisteredNFT = new MockERC721("Unregistered", "UNREG");
        unregisteredNFT.mint(user, 1);

        vm.startPrank(user);
        unregisteredNFT.setApprovalForAll(address(srcBridge), true);

        IONFTBridge.BridgeParams memory params = IONFTBridge.BridgeParams({
            dstEid: DST_EID,
            collection: address(unregisteredNFT),
            tokenId: 1,
            receiver: receiver,
            options: ""
        });

        vm.expectRevert(IONFTBridge.BridgeNotSupported.selector);
        srcBridge.bridge{value: 0.1 ether}(params);
        vm.stopPrank();
    }

    // =========================================================================
    // Fee Estimation Tests
    // =========================================================================

    function test_EstimateFee() public view {
        IONFTBridge.BridgeParams memory params = IONFTBridge.BridgeParams({
            dstEid: DST_EID,
            collection: address(originalNFT),
            tokenId: tokenId,
            receiver: receiver,
            options: ""
        });

        (uint256 nativeFee, uint256 lzTokenFee) = srcBridge.estimateFee(params);

        assertGt(nativeFee, 0, "Native fee should be greater than 0");
        assertEq(lzTokenFee, 0, "LZ token fee should be 0 (not using LZ token)");
    }

    // =========================================================================
    // Bridge Support Check Tests
    // =========================================================================

    function test_IsBridgeSupported() public view {
        assertTrue(
            srcBridge.isBridgeSupported(address(originalNFT), DST_EID),
            "Should be supported"
        );
        assertFalse(
            srcBridge.isBridgeSupported(address(originalNFT), 99999),
            "Should not be supported for unknown chain"
        );
    }

    // =========================================================================
    // Admin Tests
    // =========================================================================

    function test_SetRegistry() public {
        BridgeRegistry newRegistry = new BridgeRegistry(owner);
        srcBridge.setRegistry(address(newRegistry));
        assertEq(address(srcBridge.registry()), address(newRegistry));
    }

    function test_SetRegistry_RevertNotOwner() public {
        BridgeRegistry newRegistry = new BridgeRegistry(owner);

        vm.prank(user);
        vm.expectRevert();
        srcBridge.setRegistry(address(newRegistry));
    }

    function test_EmergencyWithdraw() public {
        // Send NFT directly to bridge (not through bridge() function)
        MockERC721 stuckNFT = new MockERC721("Stuck NFT", "STUCK");
        stuckNFT.mint(address(srcBridge), 1);

        // Owner can withdraw
        srcBridge.emergencyWithdraw(address(stuckNFT), 1, owner);
        assertEq(stuckNFT.ownerOf(1), owner);
    }

    function test_EmergencyWithdraw_RevertIfLocked() public {
        // Bridge NFT (locks it)
        vm.startPrank(user);
        originalNFT.setApprovalForAll(address(srcBridge), true);

        IONFTBridge.BridgeParams memory params = IONFTBridge.BridgeParams({
            dstEid: DST_EID,
            collection: address(originalNFT),
            tokenId: tokenId,
            receiver: receiver,
            options: ""
        });

        // Get exact fee estimate (OApp requires exact match)
        (uint256 nativeFee,) = srcBridge.estimateFee(params);
        srcBridge.bridge{value: nativeFee}(params);
        vm.stopPrank();

        // Try to emergency withdraw locked NFT - should fail
        vm.expectRevert(IONFTBridge.TransferFailed.selector);
        srcBridge.emergencyWithdraw(address(originalNFT), tokenId, owner);
    }

    // =========================================================================
    // ERC721 Receiver Test
    // =========================================================================

    function test_OnERC721Received() public view {
        bytes4 selector = srcBridge.onERC721Received(address(0), address(0), 0, "");
        assertEq(selector, srcBridge.onERC721Received.selector);
    }
}
