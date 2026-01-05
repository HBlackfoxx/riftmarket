// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console} from "forge-std/Test.sol";
import {WrappedNFT} from "../../src/bridge/WrappedNFT.sol";
import {IWrappedNFT} from "../../src/bridge/interfaces/IWrappedNFT.sol";

/**
 * @title WrappedNFTTest
 * @notice Tests for the WrappedNFT contract
 */
contract WrappedNFTTest is Test {
    // =========================================================================
    // State Variables
    // =========================================================================

    WrappedNFT public wrappedNFT;

    address public owner = address(this);
    address public bridge = address(0xBBB);
    address public user = address(0x1);
    address public user2 = address(0x2);

    // Original NFT info
    uint32 public constant ORIGINAL_CHAIN_EID = 30101;
    bytes32 public originalCollection = bytes32(uint256(uint160(address(0xAAA))));
    uint256 public originalTokenId = 100;
    string public tokenURI = "https://api.example.com/token/100";

    // =========================================================================
    // Setup
    // =========================================================================

    function setUp() public {
        wrappedNFT = new WrappedNFT(
            bridge,
            "Wrapped Test NFT",
            "wTEST",
            owner
        );
    }

    // =========================================================================
    // Mint Tests
    // =========================================================================

    function test_Mint_Success() public {
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            tokenURI
        );

        // Verify minting
        assertEq(wrappedNFT.ownerOf(wrappedTokenId), user);
        assertEq(wrappedNFT.tokenURI(wrappedTokenId), tokenURI);

        // Verify original info stored
        IWrappedNFT.OriginalNFT memory original = wrappedNFT.getOriginal(wrappedTokenId);
        assertEq(original.chainEid, ORIGINAL_CHAIN_EID);
        assertEq(original.collection, originalCollection);
        assertEq(original.tokenId, originalTokenId);
    }

    function test_Mint_GeneratesUniqueTokenIds() public {
        vm.startPrank(bridge);

        uint256 tokenId1 = wrappedNFT.mint(user, ORIGINAL_CHAIN_EID, originalCollection, 1, "");
        uint256 tokenId2 = wrappedNFT.mint(user, ORIGINAL_CHAIN_EID, originalCollection, 2, "");
        uint256 tokenId3 = wrappedNFT.mint(user, 30184, originalCollection, 1, ""); // Different chain

        vm.stopPrank();

        // All token IDs should be unique
        assertTrue(tokenId1 != tokenId2);
        assertTrue(tokenId1 != tokenId3);
        assertTrue(tokenId2 != tokenId3);
    }

    function test_Mint_RevertNotBridge() public {
        vm.prank(user);
        vm.expectRevert(IWrappedNFT.OnlyBridge.selector);
        wrappedNFT.mint(user, ORIGINAL_CHAIN_EID, originalCollection, originalTokenId, tokenURI);
    }

    function test_Mint_RevertToZeroAddress() public {
        vm.prank(bridge);
        // ERC721 reverts with ERC721InvalidReceiver(address(0))
        vm.expectRevert();
        wrappedNFT.mint(address(0), ORIGINAL_CHAIN_EID, originalCollection, originalTokenId, tokenURI);
    }

    // =========================================================================
    // Burn Tests
    // =========================================================================

    function test_Burn_Success() public {
        // Mint first
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            tokenURI
        );

        // Bridge burns (no approval needed since bridge owns the burn function)
        vm.prank(bridge);
        wrappedNFT.burn(wrappedTokenId);

        // Verify burned
        vm.expectRevert();
        wrappedNFT.ownerOf(wrappedTokenId);
    }

    function test_Burn_RevertNotBridge() public {
        // Mint first
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            tokenURI
        );

        // User tries to burn directly
        vm.prank(user);
        vm.expectRevert(IWrappedNFT.OnlyBridge.selector);
        wrappedNFT.burn(wrappedTokenId);
    }

    function test_Burn_RevertNonexistentToken() public {
        vm.prank(bridge);
        vm.expectRevert(IWrappedNFT.TokenNotFound.selector);
        wrappedNFT.burn(999);
    }

    // =========================================================================
    // GetOriginal Tests
    // =========================================================================

    function test_GetOriginal() public {
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            tokenURI
        );

        IWrappedNFT.OriginalNFT memory original = wrappedNFT.getOriginal(wrappedTokenId);

        assertEq(original.chainEid, ORIGINAL_CHAIN_EID);
        assertEq(original.collection, originalCollection);
        assertEq(original.tokenId, originalTokenId);
    }

    function test_GetOriginal_RevertNonexistent() public {
        vm.expectRevert(IWrappedNFT.TokenNotFound.selector);
        wrappedNFT.getOriginal(999);
    }

    // =========================================================================
    // GetWrappedTokenId Tests
    // =========================================================================

    function test_GetWrappedTokenId() public {
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            tokenURI
        );

        uint256 lookupId = wrappedNFT.getWrappedTokenId(
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId
        );

        assertEq(lookupId, wrappedTokenId);
    }

    function test_GetWrappedTokenId_ReturnsZeroIfNotExists() public view {
        uint256 lookupId = wrappedNFT.getWrappedTokenId(
            ORIGINAL_CHAIN_EID,
            originalCollection,
            999
        );

        assertEq(lookupId, 0);
    }

    // =========================================================================
    // Token URI Tests
    // =========================================================================

    function test_TokenURI_ReturnsCorrectURI() public {
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            "https://custom-uri.com/metadata.json"
        );

        assertEq(wrappedNFT.tokenURI(wrappedTokenId), "https://custom-uri.com/metadata.json");
    }

    function test_TokenURI_EmptyURI() public {
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            ""
        );

        assertEq(wrappedNFT.tokenURI(wrappedTokenId), "");
    }

    // =========================================================================
    // Bridge Address Test
    // =========================================================================

    function test_BridgeAddress() public view {
        assertEq(wrappedNFT.bridge(), bridge);
    }

    // =========================================================================
    // ERC721 Standard Tests
    // =========================================================================

    function test_Transfer() public {
        // Mint
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            tokenURI
        );

        // Transfer
        vm.prank(user);
        wrappedNFT.transferFrom(user, user2, wrappedTokenId);

        assertEq(wrappedNFT.ownerOf(wrappedTokenId), user2);
    }

    function test_SafeTransfer() public {
        // Mint
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            tokenURI
        );

        // Safe transfer
        vm.prank(user);
        wrappedNFT.safeTransferFrom(user, user2, wrappedTokenId);

        assertEq(wrappedNFT.ownerOf(wrappedTokenId), user2);
    }

    function test_Approve() public {
        // Mint
        vm.prank(bridge);
        uint256 wrappedTokenId = wrappedNFT.mint(
            user,
            ORIGINAL_CHAIN_EID,
            originalCollection,
            originalTokenId,
            tokenURI
        );

        // Approve
        vm.prank(user);
        wrappedNFT.approve(user2, wrappedTokenId);

        assertEq(wrappedNFT.getApproved(wrappedTokenId), user2);
    }

    function test_ApprovalForAll() public {
        vm.prank(user);
        wrappedNFT.setApprovalForAll(user2, true);

        assertTrue(wrappedNFT.isApprovedForAll(user, user2));
    }

    // =========================================================================
    // SupportsInterface Tests
    // =========================================================================

    function test_SupportsInterface() public view {
        // ERC165
        assertTrue(wrappedNFT.supportsInterface(0x01ffc9a7));
        // ERC721
        assertTrue(wrappedNFT.supportsInterface(0x80ac58cd));
        // ERC721Metadata
        assertTrue(wrappedNFT.supportsInterface(0x5b5e139f));
    }

    // =========================================================================
    // Metadata Tests
    // =========================================================================

    function test_Name() public view {
        assertEq(wrappedNFT.name(), "Wrapped Test NFT");
    }

    function test_Symbol() public view {
        assertEq(wrappedNFT.symbol(), "wTEST");
    }
}
