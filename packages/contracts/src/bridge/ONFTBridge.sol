// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC721Metadata} from "@openzeppelin/contracts/token/ERC721/extensions/IERC721Metadata.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {OApp, MessagingFee, MessagingReceipt, Origin} from "@layerzerolabs/oapp/contracts/oapp/OApp.sol";
import {OptionsBuilder} from "@layerzerolabs/oapp/contracts/oapp/libs/OptionsBuilder.sol";

import {IONFTBridge} from "./interfaces/IONFTBridge.sol";
import {IWrappedNFT} from "./interfaces/IWrappedNFT.sol";
import {IBridgeRegistry} from "./interfaces/IBridgeRegistry.sol";

/**
 * @title ONFTBridge
 * @author Riftmarket
 * @notice Cross-chain NFT bridge using LayerZero v2
 * @dev Implements lock-and-mint mechanism for bridging NFTs
 *
 * Flow:
 * 1. User calls bridge() on source chain
 * 2. Original NFT is locked in this contract
 * 3. Cross-chain message sent via LayerZero
 * 4. Destination bridge receives message and mints wrapped NFT
 *
 * Return flow:
 * 1. User calls bridgeBack() with wrapped NFT
 * 2. Wrapped NFT is burned
 * 3. Cross-chain message sent to original chain
 * 4. Original NFT is unlocked and sent to receiver
 */
contract ONFTBridge is IONFTBridge, OApp, ReentrancyGuard {
    using OptionsBuilder for bytes;

    // =========================================================================
    // Constants
    // =========================================================================

    /// @notice Message type for locking (bridge to destination)
    uint8 public constant MSG_TYPE_LOCK = 1;

    /// @notice Message type for unlocking (bridge back to source)
    uint8 public constant MSG_TYPE_UNLOCK = 2;

    /// @notice Default gas limit for destination execution
    uint128 public constant DEFAULT_GAS_LIMIT = 200_000;

    // =========================================================================
    // State Variables
    // =========================================================================

    /// @notice The bridge registry for collection mappings
    IBridgeRegistry public registry;

    /// @notice The local chain's endpoint ID
    uint32 public immutable localEid;

    /// @notice Mapping: collection => tokenId => locked (original NFTs locked in bridge)
    mapping(address => mapping(uint256 => bool)) public isLocked;

    /// @notice Mapping: collection => tokenId => original owner (who locked the NFT)
    mapping(address => mapping(uint256 => address)) public originalOwner;

    // =========================================================================
    // Constructor
    // =========================================================================

    /**
     * @notice Initialize the bridge contract
     * @param _endpoint LayerZero endpoint address
     * @param _owner Owner address for OApp configuration
     * @param _registry Bridge registry address
     * @param _localEid Local chain's LayerZero endpoint ID
     */
    constructor(
        address _endpoint,
        address _owner,
        address _registry,
        uint32 _localEid
    ) OApp(_endpoint, _owner) Ownable(_owner) {
        registry = IBridgeRegistry(_registry);
        localEid = _localEid;
    }

    // =========================================================================
    // External Functions
    // =========================================================================

    /**
     * @inheritdoc IONFTBridge
     */
    function bridge(BridgeParams calldata params)
        external
        payable
        override
        nonReentrant
        returns (bytes32 guid)
    {
        // Validate
        if (params.collection == address(0)) revert InvalidCollection();
        if (params.receiver == address(0)) revert InvalidDestination();

        IERC721 nft = IERC721(params.collection);

        // Check ownership and approval
        if (nft.ownerOf(params.tokenId) != msg.sender) revert NotTokenOwner();
        if (!nft.isApprovedForAll(msg.sender, address(this))) {
            if (nft.getApproved(params.tokenId) != address(this)) {
                revert NotApproved();
            }
        }

        // Check bridge is supported (collection registered for this destination)
        if (!registry.isRegistered(params.collection, params.dstEid)) {
            revert BridgeNotSupported();
        }

        // Lock the NFT
        nft.transferFrom(msg.sender, address(this), params.tokenId);
        isLocked[params.collection][params.tokenId] = true;
        originalOwner[params.collection][params.tokenId] = msg.sender;

        // Get token URI for metadata preservation
        string memory tokenURI = "";
        try IERC721Metadata(params.collection).tokenURI(params.tokenId) returns (string memory uri) {
            tokenURI = uri;
        } catch {}

        // Build payload
        NFTPayload memory payload = NFTPayload({
            originalCollection: bytes32(uint256(uint160(params.collection))),
            tokenId: params.tokenId,
            srcEid: localEid,
            originalOwner: msg.sender,
            tokenURI: tokenURI
        });

        bytes memory encodedPayload = abi.encode(MSG_TYPE_LOCK, payload, params.receiver);

        // Get messaging fee
        MessagingFee memory fee = _quote(params.dstEid, encodedPayload, params.options, false);

        // Send cross-chain message
        MessagingReceipt memory receipt = _lzSend(
            params.dstEid,
            encodedPayload,
            params.options,
            fee,
            payable(msg.sender)
        );

        guid = receipt.guid;

        emit NFTLocked(
            guid,
            params.collection,
            params.tokenId,
            msg.sender,
            params.dstEid,
            params.receiver
        );
    }

    /**
     * @inheritdoc IONFTBridge
     */
    function bridgeBack(BridgeParams calldata params)
        external
        payable
        override
        nonReentrant
        returns (bytes32 guid)
    {
        // params.collection here is the WRAPPED collection
        IWrappedNFT wrappedNFT = IWrappedNFT(params.collection);

        // Check ownership
        if (wrappedNFT.ownerOf(params.tokenId) != msg.sender) revert NotTokenOwner();
        if (!wrappedNFT.isApprovedForAll(msg.sender, address(this))) {
            if (wrappedNFT.getApproved(params.tokenId) != address(this)) {
                revert NotApproved();
            }
        }

        // Get original NFT info
        IWrappedNFT.OriginalNFT memory original = wrappedNFT.getOriginal(params.tokenId);

        // Destination must be the original chain
        if (params.dstEid != original.chainEid) revert InvalidDestination();

        // Burn the wrapped NFT
        wrappedNFT.burn(params.tokenId);

        // Build payload for unlock
        NFTPayload memory payload = NFTPayload({
            originalCollection: original.collection,
            tokenId: original.tokenId,
            srcEid: original.chainEid,
            originalOwner: msg.sender,
            tokenURI: "" // Not needed for unlock
        });

        bytes memory encodedPayload = abi.encode(MSG_TYPE_UNLOCK, payload, params.receiver);

        // Get messaging fee
        MessagingFee memory fee = _quote(params.dstEid, encodedPayload, params.options, false);

        // Send cross-chain message
        MessagingReceipt memory receipt = _lzSend(
            params.dstEid,
            encodedPayload,
            params.options,
            fee,
            payable(msg.sender)
        );

        guid = receipt.guid;

        emit NFTBurned(
            guid,
            params.collection,
            params.tokenId,
            msg.sender,
            params.dstEid
        );
    }

    /**
     * @inheritdoc IONFTBridge
     */
    function estimateFee(BridgeParams calldata params)
        external
        view
        override
        returns (uint256 nativeFee, uint256 lzTokenFee)
    {
        // Build a sample payload for estimation
        NFTPayload memory payload = NFTPayload({
            originalCollection: bytes32(uint256(uint160(params.collection))),
            tokenId: params.tokenId,
            srcEid: localEid,
            originalOwner: msg.sender,
            tokenURI: "" // Estimate with empty URI (actual may be larger)
        });

        bytes memory encodedPayload = abi.encode(MSG_TYPE_LOCK, payload, params.receiver);

        bytes memory options = params.options.length > 0
            ? params.options
            : OptionsBuilder.newOptions().addExecutorLzReceiveOption(DEFAULT_GAS_LIMIT, 0);

        MessagingFee memory fee = _quote(params.dstEid, encodedPayload, options, false);

        return (fee.nativeFee, fee.lzTokenFee);
    }

    /**
     * @inheritdoc IONFTBridge
     */
    function isBridgeSupported(address collection, uint32 dstEid)
        external
        view
        override
        returns (bool supported)
    {
        return registry.isRegistered(collection, dstEid);
    }

    // =========================================================================
    // LayerZero Receive
    // =========================================================================

    /**
     * @dev Called when a cross-chain message is received
     */
    function _lzReceive(
        Origin calldata _origin,
        bytes32 _guid,
        bytes calldata _message,
        address /*_executor*/,
        bytes calldata /*_extraData*/
    ) internal override {
        // Decode message
        (uint8 msgType, NFTPayload memory payload, address receiver) =
            abi.decode(_message, (uint8, NFTPayload, address));

        if (msgType == MSG_TYPE_LOCK) {
            // Message from source chain: mint wrapped NFT
            _handleLock(_guid, payload, receiver, _origin.srcEid);
        } else if (msgType == MSG_TYPE_UNLOCK) {
            // Message from destination chain: unlock original NFT
            _handleUnlock(_guid, payload, receiver);
        }
    }

    // =========================================================================
    // Internal Functions
    // =========================================================================

    /**
     * @dev Handle lock message - mint wrapped NFT on destination chain
     */
    function _handleLock(
        bytes32 guid,
        NFTPayload memory payload,
        address receiver,
        uint32 srcEid
    ) internal {
        // Get wrapped collection for this original collection
        address originalCollection = address(uint160(uint256(payload.originalCollection)));
        address wrappedCollection = registry.getWrappedCollection(originalCollection, srcEid);

        if (wrappedCollection == address(0)) {
            // No wrapped collection registered - should not happen if bridge() validated
            revert BridgeNotSupported();
        }

        // Mint wrapped NFT
        IWrappedNFT(wrappedCollection).mint(
            receiver,
            srcEid,
            payload.originalCollection,
            payload.tokenId,
            payload.tokenURI
        );

        emit NFTReceived(
            guid,
            wrappedCollection,
            payload.tokenId,
            receiver,
            srcEid
        );
    }

    /**
     * @dev Handle unlock message - unlock original NFT on source chain
     */
    function _handleUnlock(
        bytes32 guid,
        NFTPayload memory payload,
        address receiver
    ) internal {
        address collection = address(uint160(uint256(payload.originalCollection)));

        // Verify NFT is locked
        if (!isLocked[collection][payload.tokenId]) {
            revert TransferFailed();
        }

        // Unlock and transfer
        isLocked[collection][payload.tokenId] = false;
        delete originalOwner[collection][payload.tokenId];

        IERC721(collection).transferFrom(address(this), receiver, payload.tokenId);

        emit NFTUnlocked(guid, collection, payload.tokenId, receiver);
    }

    // =========================================================================
    // Admin Functions
    // =========================================================================

    /**
     * @notice Update the bridge registry
     * @param _registry New registry address
     */
    function setRegistry(address _registry) external onlyOwner {
        registry = IBridgeRegistry(_registry);
    }

    /**
     * @notice Emergency withdraw a stuck NFT (only owner, only if not properly locked)
     * @param collection NFT collection
     * @param tokenId Token ID
     * @param to Receiver address
     */
    function emergencyWithdraw(address collection, uint256 tokenId, address to) external onlyOwner {
        // Only allow withdrawal if NFT is not properly locked
        // This is for edge cases where tokens are sent directly to the contract
        if (isLocked[collection][tokenId]) revert TransferFailed();

        IERC721(collection).transferFrom(address(this), to, tokenId);
    }

    // =========================================================================
    // ERC721 Receiver
    // =========================================================================

    /**
     * @notice Handle ERC721 safe transfers
     */
    function onERC721Received(
        address,
        address,
        uint256,
        bytes calldata
    ) external pure returns (bytes4) {
        return this.onERC721Received.selector;
    }
}
