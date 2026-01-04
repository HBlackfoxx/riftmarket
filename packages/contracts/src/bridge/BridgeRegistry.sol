// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {IBridgeRegistry} from "./interfaces/IBridgeRegistry.sol";

/**
 * @title BridgeRegistry
 * @author Riftmarket
 * @notice Registry for mapping original collections to wrapped collections across chains
 * @dev Only owner can register/deactivate collections
 */
contract BridgeRegistry is IBridgeRegistry, Ownable {
    // =========================================================================
    // State Variables
    // =========================================================================

    /// @notice Mapping: original collection => destination chain => wrapped collection info
    mapping(address => mapping(uint32 => CollectionMapping)) private _mappings;

    /// @notice Mapping: original collection => array of supported destination chains
    mapping(address => uint32[]) private _supportedChains;

    /// @notice Mapping: wrapped collection => original collection (reverse lookup)
    mapping(address => address) private _reverseMapping;

    // =========================================================================
    // Constructor
    // =========================================================================

    constructor(address _owner) Ownable(_owner) {}

    // =========================================================================
    // External Functions
    // =========================================================================

    /**
     * @inheritdoc IBridgeRegistry
     */
    function registerCollection(
        address originalCollection,
        uint32 dstEid,
        address wrappedCollection
    ) external override onlyOwner {
        if (originalCollection == address(0) || wrappedCollection == address(0)) {
            revert InvalidAddress();
        }

        CollectionMapping storage mapping_ = _mappings[originalCollection][dstEid];
        if (mapping_.wrappedCollection != address(0)) {
            revert AlreadyRegistered();
        }

        // Store the mapping
        mapping_.chainEid = dstEid;
        mapping_.wrappedCollection = wrappedCollection;
        mapping_.isActive = true;

        // Add to supported chains list
        _supportedChains[originalCollection].push(dstEid);

        // Store reverse mapping
        _reverseMapping[wrappedCollection] = originalCollection;

        emit CollectionRegistered(originalCollection, dstEid, wrappedCollection);
    }

    /**
     * @inheritdoc IBridgeRegistry
     */
    function deactivateCollection(address originalCollection, uint32 dstEid)
        external
        override
        onlyOwner
    {
        CollectionMapping storage mapping_ = _mappings[originalCollection][dstEid];
        if (mapping_.wrappedCollection == address(0)) {
            revert NotRegistered();
        }

        mapping_.isActive = false;

        emit CollectionDeactivated(originalCollection, dstEid);
    }

    /**
     * @inheritdoc IBridgeRegistry
     */
    function activateCollection(address originalCollection, uint32 dstEid)
        external
        override
        onlyOwner
    {
        CollectionMapping storage mapping_ = _mappings[originalCollection][dstEid];
        if (mapping_.wrappedCollection == address(0)) {
            revert NotRegistered();
        }

        mapping_.isActive = true;

        emit CollectionActivated(originalCollection, dstEid);
    }

    // =========================================================================
    // View Functions
    // =========================================================================

    /**
     * @inheritdoc IBridgeRegistry
     */
    function getWrappedCollection(address originalCollection, uint32 dstEid)
        external
        view
        override
        returns (address wrappedCollection)
    {
        CollectionMapping storage mapping_ = _mappings[originalCollection][dstEid];
        if (mapping_.isActive) {
            return mapping_.wrappedCollection;
        }
        return address(0);
    }

    /**
     * @inheritdoc IBridgeRegistry
     */
    function isRegistered(address originalCollection, uint32 dstEid)
        external
        view
        override
        returns (bool registered)
    {
        CollectionMapping storage mapping_ = _mappings[originalCollection][dstEid];
        return mapping_.wrappedCollection != address(0) && mapping_.isActive;
    }

    /**
     * @inheritdoc IBridgeRegistry
     */
    function getSupportedChains(address originalCollection)
        external
        view
        override
        returns (uint32[] memory chainEids)
    {
        uint32[] storage allChains = _supportedChains[originalCollection];

        // Count active chains
        uint256 activeCount = 0;
        for (uint256 i = 0; i < allChains.length; i++) {
            if (_mappings[originalCollection][allChains[i]].isActive) {
                activeCount++;
            }
        }

        // Build array of active chains
        chainEids = new uint32[](activeCount);
        uint256 index = 0;
        for (uint256 i = 0; i < allChains.length; i++) {
            if (_mappings[originalCollection][allChains[i]].isActive) {
                chainEids[index++] = allChains[i];
            }
        }
    }

    /**
     * @notice Get the original collection for a wrapped collection
     * @param wrappedCollection Wrapped collection address
     * @return originalCollection Original collection address
     */
    function getOriginalCollection(address wrappedCollection)
        external
        view
        returns (address originalCollection)
    {
        return _reverseMapping[wrappedCollection];
    }

    /**
     * @notice Get full mapping info for a collection on a destination chain
     * @param originalCollection Original collection address
     * @param dstEid Destination chain endpoint ID
     * @return mapping_ The collection mapping info
     */
    function getMapping(address originalCollection, uint32 dstEid)
        external
        view
        returns (CollectionMapping memory mapping_)
    {
        return _mappings[originalCollection][dstEid];
    }
}
