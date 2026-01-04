// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

import {IWrappedNFT} from "./interfaces/IWrappedNFT.sol";

/**
 * @title WrappedNFT
 * @author Riftmarket
 * @notice ERC721 contract for wrapped NFTs on destination chains
 * @dev Only the bridge contract can mint and burn tokens
 */
contract WrappedNFT is IWrappedNFT, ERC721, ERC721URIStorage, Ownable {
    // =========================================================================
    // State Variables
    // =========================================================================

    /// @notice The bridge contract address (only this can mint/burn)
    address public immutable override bridge;

    /// @notice Counter for wrapped token IDs
    uint256 private _nextTokenId;

    /// @notice Mapping from wrapped token ID to original NFT info
    mapping(uint256 => OriginalNFT) private _originals;

    /// @notice Mapping from original NFT hash to wrapped token ID
    /// @dev Hash = keccak256(chainEid, collection, tokenId)
    mapping(bytes32 => uint256) private _wrappedTokenIds;

    // =========================================================================
    // Constructor
    // =========================================================================

    /**
     * @notice Initialize the wrapped NFT contract
     * @param _bridge The bridge contract address
     * @param _name Token name (e.g., "Wrapped Bored Apes")
     * @param _symbol Token symbol (e.g., "wBAYC")
     * @param _owner Contract owner for admin functions
     */
    constructor(
        address _bridge,
        string memory _name,
        string memory _symbol,
        address _owner
    ) ERC721(_name, _symbol) Ownable(_owner) {
        bridge = _bridge;
        _nextTokenId = 1; // Start from 1
    }

    // =========================================================================
    // Modifiers
    // =========================================================================

    modifier onlyBridge() {
        if (msg.sender != bridge) revert OnlyBridge();
        _;
    }

    // =========================================================================
    // External Functions
    // =========================================================================

    /**
     * @inheritdoc IWrappedNFT
     */
    function mint(
        address receiver,
        uint32 originalChainEid,
        bytes32 originalCollection,
        uint256 originalTokenId,
        string calldata _tokenURI
    ) external override onlyBridge returns (uint256 wrappedTokenId) {
        // Get next token ID
        wrappedTokenId = _nextTokenId++;

        // Store original NFT info
        _originals[wrappedTokenId] = OriginalNFT({
            chainEid: originalChainEid,
            collection: originalCollection,
            tokenId: originalTokenId
        });

        // Store reverse mapping
        bytes32 originalHash = _getOriginalHash(originalChainEid, originalCollection, originalTokenId);
        _wrappedTokenIds[originalHash] = wrappedTokenId;

        // Mint the wrapped token
        _safeMint(receiver, wrappedTokenId);
        _setTokenURI(wrappedTokenId, _tokenURI);

        emit Minted(wrappedTokenId, originalChainEid, originalCollection, originalTokenId, receiver);
    }

    /**
     * @inheritdoc IWrappedNFT
     */
    function burn(uint256 wrappedTokenId) external override onlyBridge {
        // Get original info before burning
        OriginalNFT memory original = _originals[wrappedTokenId];
        if (original.chainEid == 0) revert TokenNotFound();

        // Clear mappings
        bytes32 originalHash = _getOriginalHash(original.chainEid, original.collection, original.tokenId);
        delete _wrappedTokenIds[originalHash];
        delete _originals[wrappedTokenId];

        // Burn the token
        _burn(wrappedTokenId);

        emit Burned(wrappedTokenId, original.chainEid, original.collection, original.tokenId);
    }

    // =========================================================================
    // View Functions
    // =========================================================================

    /**
     * @inheritdoc IWrappedNFT
     */
    function getOriginal(uint256 wrappedTokenId)
        external
        view
        override
        returns (OriginalNFT memory original)
    {
        original = _originals[wrappedTokenId];
        if (original.chainEid == 0) revert TokenNotFound();
    }

    /**
     * @inheritdoc IWrappedNFT
     */
    function getWrappedTokenId(
        uint32 originalChainEid,
        bytes32 originalCollection,
        uint256 originalTokenId
    ) external view override returns (uint256 wrappedTokenId) {
        bytes32 originalHash = _getOriginalHash(originalChainEid, originalCollection, originalTokenId);
        return _wrappedTokenIds[originalHash];
    }

    /**
     * @notice Get the token URI
     */
    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    /**
     * @notice Check if interface is supported
     */
    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(IERC165, ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }

    // =========================================================================
    // Internal Functions
    // =========================================================================

    function _getOriginalHash(
        uint32 chainEid,
        bytes32 collection,
        uint256 tokenId
    ) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(chainEid, collection, tokenId));
    }
}
