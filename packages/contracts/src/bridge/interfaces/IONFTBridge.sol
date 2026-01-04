// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title IONFTBridge
 * @notice Interface for the cross-chain NFT bridge
 */
interface IONFTBridge {
    // =========================================================================
    // Structs
    // =========================================================================

    struct BridgeParams {
        address collection;       // Original NFT collection address
        uint256 tokenId;          // Token ID to bridge
        uint32 dstEid;            // Destination chain endpoint ID
        address receiver;         // Receiver on destination chain
        bytes options;            // LayerZero options (gas, etc.)
    }

    struct NFTPayload {
        bytes32 originalCollection;  // Original collection address (as bytes32 for cross-chain)
        uint256 tokenId;             // Token ID
        uint32 srcEid;               // Source chain endpoint ID
        address originalOwner;       // Original owner before bridging
        string tokenURI;             // Token metadata URI
    }

    // =========================================================================
    // Events
    // =========================================================================

    /// @notice Emitted when NFT is locked and sent cross-chain
    event NFTLocked(
        bytes32 indexed guid,
        address indexed collection,
        uint256 indexed tokenId,
        address sender,
        uint32 dstEid,
        address receiver
    );

    /// @notice Emitted when wrapped NFT is minted on destination chain
    event NFTReceived(
        bytes32 indexed guid,
        address indexed wrappedCollection,
        uint256 indexed tokenId,
        address receiver,
        uint32 srcEid
    );

    /// @notice Emitted when wrapped NFT is burned and unlock message sent
    event NFTBurned(
        bytes32 indexed guid,
        address indexed wrappedCollection,
        uint256 indexed tokenId,
        address sender,
        uint32 dstEid
    );

    /// @notice Emitted when original NFT is unlocked
    event NFTUnlocked(
        bytes32 indexed guid,
        address indexed collection,
        uint256 indexed tokenId,
        address receiver
    );

    // =========================================================================
    // Errors
    // =========================================================================

    error NotTokenOwner();
    error NotApproved();
    error InvalidCollection();
    error InvalidDestination();
    error BridgeNotSupported();
    error TransferFailed();

    // =========================================================================
    // Functions
    // =========================================================================

    /**
     * @notice Bridge NFT to another chain (locks original, mints wrapped on dest)
     * @param params Bridge parameters
     * @return guid The LayerZero message GUID
     */
    function bridge(BridgeParams calldata params) external payable returns (bytes32 guid);

    /**
     * @notice Bridge wrapped NFT back (burns wrapped, unlocks original)
     * @param params Bridge parameters (collection = wrapped collection)
     * @return guid The LayerZero message GUID
     */
    function bridgeBack(BridgeParams calldata params) external payable returns (bytes32 guid);

    /**
     * @notice Estimate the gas cost for bridging
     * @param params Bridge parameters
     * @return nativeFee The native token fee
     * @return lzTokenFee The LZ token fee (if paying with LZ token)
     */
    function estimateFee(BridgeParams calldata params)
        external
        view
        returns (uint256 nativeFee, uint256 lzTokenFee);

    /**
     * @notice Check if a collection can be bridged to a destination
     * @param collection Collection address
     * @param dstEid Destination endpoint ID
     * @return supported Whether bridging is supported
     */
    function isBridgeSupported(address collection, uint32 dstEid) external view returns (bool supported);
}
