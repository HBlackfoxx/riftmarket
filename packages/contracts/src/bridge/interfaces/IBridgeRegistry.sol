// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title IBridgeRegistry
 * @notice Interface for the bridge registry (maps collections across chains)
 */
interface IBridgeRegistry {
    // =========================================================================
    // Structs
    // =========================================================================

    struct CollectionMapping {
        uint32 chainEid;              // Chain endpoint ID where wrapped collection exists
        address wrappedCollection;     // Wrapped collection address on that chain
        bool isActive;                 // Whether this mapping is active
    }

    // =========================================================================
    // Events
    // =========================================================================

    event CollectionRegistered(
        address indexed originalCollection,
        uint32 indexed chainEid,
        address wrappedCollection
    );

    event CollectionDeactivated(
        address indexed originalCollection,
        uint32 indexed chainEid
    );

    event CollectionActivated(
        address indexed originalCollection,
        uint32 indexed chainEid
    );

    // =========================================================================
    // Errors
    // =========================================================================

    error AlreadyRegistered();
    error NotRegistered();
    error InvalidAddress();

    // =========================================================================
    // Functions
    // =========================================================================

    /**
     * @notice Register a wrapped collection for an original collection on a destination chain
     * @param originalCollection Original collection address (on current chain)
     * @param dstEid Destination chain endpoint ID
     * @param wrappedCollection Wrapped collection address on destination chain
     */
    function registerCollection(
        address originalCollection,
        uint32 dstEid,
        address wrappedCollection
    ) external;

    /**
     * @notice Deactivate a collection mapping
     * @param originalCollection Original collection address
     * @param dstEid Destination chain endpoint ID
     */
    function deactivateCollection(address originalCollection, uint32 dstEid) external;

    /**
     * @notice Activate a previously deactivated collection mapping
     * @param originalCollection Original collection address
     * @param dstEid Destination chain endpoint ID
     */
    function activateCollection(address originalCollection, uint32 dstEid) external;

    /**
     * @notice Get wrapped collection address for an original collection on a destination chain
     * @param originalCollection Original collection address
     * @param dstEid Destination chain endpoint ID
     * @return wrappedCollection Wrapped collection address (address(0) if not registered)
     */
    function getWrappedCollection(address originalCollection, uint32 dstEid)
        external
        view
        returns (address wrappedCollection);

    /**
     * @notice Check if a collection is registered for a destination chain
     * @param originalCollection Original collection address
     * @param dstEid Destination chain endpoint ID
     * @return registered Whether the collection is registered and active
     */
    function isRegistered(address originalCollection, uint32 dstEid)
        external
        view
        returns (bool registered);

    /**
     * @notice Get all destination chains where a collection can be bridged
     * @param originalCollection Original collection address
     * @return chainEids Array of destination chain endpoint IDs
     */
    function getSupportedChains(address originalCollection)
        external
        view
        returns (uint32[] memory chainEids);
}
