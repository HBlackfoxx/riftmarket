// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IRoyaltyEngine
 * @notice Interface for the royalty engine that calculates and distributes royalties
 */
interface IRoyaltyEngine {
    // =========================================================================
    // Structs
    // =========================================================================

    struct RoyaltyInfo {
        address receiver;
        uint256 amount;
    }

    // =========================================================================
    // Events
    // =========================================================================

    event RoyaltyPaid(
        address indexed collection,
        uint256 indexed tokenId,
        address indexed receiver,
        address paymentToken,
        uint256 amount
    );

    event DefaultRoyaltySet(address indexed collection, address receiver, uint96 feeBps);

    // =========================================================================
    // Errors
    // =========================================================================

    error InvalidRoyaltyBps();
    error RoyaltyTooHigh();
    error ZeroAddress();

    // =========================================================================
    // Functions
    // =========================================================================

    /**
     * @notice Get royalty info for a token sale
     * @param collection The NFT contract address
     * @param tokenId The token ID
     * @param salePrice The sale price
     * @return receiver The royalty receiver address
     * @return royaltyAmount The royalty amount
     */
    function getRoyaltyInfo(
        address collection,
        uint256 tokenId,
        uint256 salePrice
    ) external view returns (address receiver, uint256 royaltyAmount);

    /**
     * @notice Get royalty info supporting multiple receivers (EIP-2981 extension)
     * @param collection The NFT contract address
     * @param tokenId The token ID
     * @param salePrice The sale price
     * @return royalties Array of royalty info
     */
    function getMultipleRoyalties(
        address collection,
        uint256 tokenId,
        uint256 salePrice
    ) external view returns (RoyaltyInfo[] memory royalties);

    /**
     * @notice Set default royalty for a collection (for collections without EIP-2981)
     * @param collection The NFT contract address
     * @param receiver The royalty receiver
     * @param feeBps The fee in basis points (e.g., 250 = 2.5%)
     */
    function setDefaultRoyalty(address collection, address receiver, uint96 feeBps) external;

    /**
     * @notice Check if a collection supports EIP-2981
     * @param collection The NFT contract address
     * @return Whether the collection supports EIP-2981
     */
    function supportsEIP2981(address collection) external view returns (bool);

    /**
     * @notice Maximum royalty percentage (in basis points)
     */
    function MAX_ROYALTY_BPS() external view returns (uint256);
}
