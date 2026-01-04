// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";

/**
 * @title IWrappedNFT
 * @notice Interface for wrapped NFT tokens (minted on destination chain)
 */
interface IWrappedNFT is IERC721 {
    // =========================================================================
    // Structs
    // =========================================================================

    struct OriginalNFT {
        uint32 chainEid;          // Original chain endpoint ID
        bytes32 collection;       // Original collection address (bytes32 for cross-chain)
        uint256 tokenId;          // Original token ID
    }

    // =========================================================================
    // Events
    // =========================================================================

    event Minted(
        uint256 indexed wrappedTokenId,
        uint32 indexed originalChainEid,
        bytes32 originalCollection,
        uint256 originalTokenId,
        address receiver
    );

    event Burned(
        uint256 indexed wrappedTokenId,
        uint32 indexed originalChainEid,
        bytes32 originalCollection,
        uint256 originalTokenId
    );

    // =========================================================================
    // Errors
    // =========================================================================

    error OnlyBridge();
    error TokenNotFound();

    // =========================================================================
    // Functions
    // =========================================================================

    /**
     * @notice Mint a wrapped NFT (only callable by bridge)
     * @param receiver Receiver address
     * @param originalChainEid Original chain endpoint ID
     * @param originalCollection Original collection address
     * @param originalTokenId Original token ID
     * @param tokenURI Token metadata URI
     * @return wrappedTokenId The minted wrapped token ID
     */
    function mint(
        address receiver,
        uint32 originalChainEid,
        bytes32 originalCollection,
        uint256 originalTokenId,
        string calldata tokenURI
    ) external returns (uint256 wrappedTokenId);

    /**
     * @notice Burn a wrapped NFT (only callable by bridge)
     * @param wrappedTokenId The wrapped token ID to burn
     */
    function burn(uint256 wrappedTokenId) external;

    /**
     * @notice Get original NFT info for a wrapped token
     * @param wrappedTokenId Wrapped token ID
     * @return original The original NFT info
     */
    function getOriginal(uint256 wrappedTokenId) external view returns (OriginalNFT memory original);

    /**
     * @notice Get wrapped token ID for an original NFT
     * @param originalChainEid Original chain endpoint ID
     * @param originalCollection Original collection address
     * @param originalTokenId Original token ID
     * @return wrappedTokenId The wrapped token ID (0 if not exists)
     */
    function getWrappedTokenId(
        uint32 originalChainEid,
        bytes32 originalCollection,
        uint256 originalTokenId
    ) external view returns (uint256 wrappedTokenId);

    /**
     * @notice Get the bridge address
     */
    function bridge() external view returns (address);
}
