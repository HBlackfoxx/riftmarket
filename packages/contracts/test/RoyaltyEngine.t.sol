// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Test, console} from "forge-std/Test.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

import {RoyaltyEngine, IRoyaltyEngine} from "../src/RoyaltyEngine.sol";
import {MockERC721} from "./mocks/MockERC721.sol";
import {MockERC2981} from "./mocks/MockERC2981.sol";

/**
 * @title RoyaltyEngineTest
 * @notice Tests for the RoyaltyEngine contract (UUPS Upgradeable)
 */
contract RoyaltyEngineTest is Test {
    RoyaltyEngine public royaltyEngine;
    MockERC721 public mockNFT;
    MockERC2981 public mockWithRoyalty;

    address public owner = address(this);
    address public royaltyReceiver = address(0x123);

    function setUp() public {
        // Deploy RoyaltyEngine (implementation + proxy)
        RoyaltyEngine royaltyEngineImpl = new RoyaltyEngine();
        ERC1967Proxy royaltyEngineProxy = new ERC1967Proxy(
            address(royaltyEngineImpl),
            abi.encodeCall(RoyaltyEngine.initialize, (owner))
        );
        royaltyEngine = RoyaltyEngine(address(royaltyEngineProxy));

        // Deploy mock NFTs
        mockNFT = new MockERC721("Mock NFT", "MNFT");
        mockWithRoyalty = new MockERC2981("Royalty NFT", "RNFT", royaltyReceiver, 500); // 5%
    }

    // =========================================================================
    // Initialization Tests
    // =========================================================================

    function test_Initialize_Success() public view {
        assertEq(royaltyEngine.version(), "1.0.0");
    }

    function test_Initialize_RevertWhen_AlreadyInitialized() public {
        vm.expectRevert();
        royaltyEngine.initialize(owner);
    }

    // =========================================================================
    // EIP-2981 Tests
    // =========================================================================

    function test_GetRoyaltyInfo_EIP2981() public view {
        // Get royalty info for EIP-2981 collection
        (address receiver, uint256 amount) =
            royaltyEngine.getRoyaltyInfo(address(mockWithRoyalty), 1, 1 ether);

        assertEq(receiver, royaltyReceiver);
        assertEq(amount, 0.05 ether); // 5%
    }

    function test_SupportsEIP2981_True() public view {
        assertTrue(royaltyEngine.supportsEIP2981(address(mockWithRoyalty)));
    }

    function test_SupportsEIP2981_False() public view {
        assertFalse(royaltyEngine.supportsEIP2981(address(mockNFT)));
    }

    // =========================================================================
    // Default Royalty Tests
    // =========================================================================

    function test_SetDefaultRoyalty() public {
        royaltyEngine.setDefaultRoyalty(address(mockNFT), royaltyReceiver, 250); // 2.5%

        (address receiver, uint256 amount) =
            royaltyEngine.getRoyaltyInfo(address(mockNFT), 1, 1 ether);

        assertEq(receiver, royaltyReceiver);
        assertEq(amount, 0.025 ether);
    }

    function test_SetDefaultRoyalty_RevertWhen_NotOwner() public {
        vm.prank(address(0x999));
        vm.expectRevert();
        royaltyEngine.setDefaultRoyalty(address(mockNFT), royaltyReceiver, 250);
    }

    function test_SetDefaultRoyalty_RevertWhen_TooHigh() public {
        vm.expectRevert(IRoyaltyEngine.RoyaltyTooHigh.selector);
        royaltyEngine.setDefaultRoyalty(address(mockNFT), royaltyReceiver, 1500); // 15%
    }

    function test_SetDefaultRoyalty_RevertWhen_ZeroAddress() public {
        vm.expectRevert(IRoyaltyEngine.ZeroAddress.selector);
        royaltyEngine.setDefaultRoyalty(address(mockNFT), address(0), 250);
    }

    // =========================================================================
    // No Royalty Tests
    // =========================================================================

    function test_GetRoyaltyInfo_NoRoyalty() public view {
        (address receiver, uint256 amount) =
            royaltyEngine.getRoyaltyInfo(address(mockNFT), 1, 1 ether);

        assertEq(receiver, address(0));
        assertEq(amount, 0);
    }

    // =========================================================================
    // Multiple Royalties Tests
    // =========================================================================

    function test_GetMultipleRoyalties() public view {
        IRoyaltyEngine.RoyaltyInfo[] memory royalties =
            royaltyEngine.getMultipleRoyalties(address(mockWithRoyalty), 1, 1 ether);

        assertEq(royalties.length, 1);
        assertEq(royalties[0].receiver, royaltyReceiver);
        assertEq(royalties[0].amount, 0.05 ether);
    }

    function test_GetMultipleRoyalties_Empty() public view {
        IRoyaltyEngine.RoyaltyInfo[] memory royalties =
            royaltyEngine.getMultipleRoyalties(address(mockNFT), 1, 1 ether);

        assertEq(royalties.length, 0);
    }

    // =========================================================================
    // Cap Royalty Tests
    // =========================================================================

    function test_RoyaltyCapped_AtMax() public {
        // Create NFT with 15% royalty (above max)
        MockERC2981 highRoyalty = new MockERC2981("High", "HIGH", royaltyReceiver, 1500);

        (address receiver, uint256 amount) =
            royaltyEngine.getRoyaltyInfo(address(highRoyalty), 1, 1 ether);

        assertEq(receiver, royaltyReceiver);
        assertEq(amount, 0.1 ether); // Capped at 10%
    }

    // =========================================================================
    // Upgrade Tests
    // =========================================================================

    function test_Upgrade_Success() public {
        // Deploy new implementation
        RoyaltyEngine newImpl = new RoyaltyEngine();

        // Upgrade
        royaltyEngine.upgradeToAndCall(address(newImpl), "");

        // Verify still works
        assertEq(royaltyEngine.version(), "1.0.0");
    }

    function test_Upgrade_RevertWhen_NotOwner() public {
        RoyaltyEngine newImpl = new RoyaltyEngine();

        vm.prank(address(0x999));
        vm.expectRevert();
        royaltyEngine.upgradeToAndCall(address(newImpl), "");
    }

    // =========================================================================
    // Fuzz Tests
    // =========================================================================

    function testFuzz_GetRoyaltyInfo_VariousPrices(uint256 salePrice) public view {
        salePrice = bound(salePrice, 1, 1000 ether);

        (address receiver, uint256 amount) =
            royaltyEngine.getRoyaltyInfo(address(mockWithRoyalty), 1, salePrice);

        assertEq(receiver, royaltyReceiver);
        assertEq(amount, (salePrice * 500) / 10_000);
    }

    function testFuzz_SetDefaultRoyalty_VariousBps(uint96 bps) public {
        bps = uint96(bound(bps, 1, 1000)); // Max 10%

        royaltyEngine.setDefaultRoyalty(address(mockNFT), royaltyReceiver, bps);

        (address receiver, uint256 amount) =
            royaltyEngine.getRoyaltyInfo(address(mockNFT), 1, 1 ether);

        assertEq(receiver, royaltyReceiver);
        assertEq(amount, (1 ether * bps) / 10_000);
    }
}
