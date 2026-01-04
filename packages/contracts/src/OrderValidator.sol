// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC1155} from "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {EIP712Upgradeable} from "@openzeppelin/contracts-upgradeable/utils/cryptography/EIP712Upgradeable.sol";

import {IMarketplace} from "./interfaces/IMarketplace.sol";

/**
 * @title OrderValidator
 * @author Riftmarket
 * @notice Validates order signatures and checks order conditions
 * @dev Can be used by external contracts to validate orders before execution
 *      Uses UUPS proxy pattern for upgradeability
 */
contract OrderValidator is Initializable, UUPSUpgradeable, OwnableUpgradeable, EIP712Upgradeable {
    using ECDSA for bytes32;

    // =========================================================================
    // Constants
    // =========================================================================

    bytes32 public constant ORDER_TYPEHASH = keccak256(
        "Order(address maker,address taker,address collection,uint256 tokenId,uint256 amount,address paymentToken,uint256 price,uint256 startTime,uint256 endTime,uint256 salt,uint8 orderType,uint8 tokenStandard,uint256 nonce)"
    );

    // =========================================================================
    // State Variables
    // =========================================================================

    /// @notice Reference to the marketplace contract
    address public marketplace;

    /// @dev Gap for future storage variables
    uint256[50] private __gap;

    // =========================================================================
    // Errors
    // =========================================================================

    error InvalidSignature();
    error OrderExpired();
    error OrderNotStarted();
    error OrderCancelled();
    error OrderAlreadyFilled();
    error InvalidPrice();
    error NotTokenOwner();
    error NotApproved();
    error InvalidTaker();

    // =========================================================================
    // Constructor (disabled for UUPS)
    // =========================================================================

    /// @custom:oz-upgrades-unsafe-allow constructor
    constructor() {
        _disableInitializers();
    }

    // =========================================================================
    // Initializer
    // =========================================================================

    /**
     * @notice Initialize the order validator contract
     * @param _marketplace Address of the marketplace contract
     * @param _owner Address of the contract owner
     */
    function initialize(address _marketplace, address _owner) external initializer {
        __Ownable_init(_owner);
        __EIP712_init("Riftmarket", "1");

        marketplace = _marketplace;
    }

    // =========================================================================
    // External Functions
    // =========================================================================

    /**
     * @notice Validate an order signature
     * @param order The order to validate
     * @param signature The EIP-712 signature
     * @param nonce The maker's current nonce
     * @return isValid Whether the signature is valid
     */
    function validateSignature(IMarketplace.Order calldata order, bytes calldata signature, uint256 nonce)
        external
        view
        returns (bool isValid)
    {
        bytes32 orderHash = _getOrderHash(order, nonce);
        address signer = ECDSA.recover(orderHash, signature);
        return signer == order.maker;
    }

    /**
     * @notice Check if an order can be fulfilled
     * @param order The order to check
     * @param signature The EIP-712 signature
     * @param nonce The maker's current nonce
     * @param taker The address attempting to fulfill
     * @return canFulfill Whether the order can be fulfilled
     * @return reason The reason if it cannot be fulfilled (empty if valid)
     */
    function canFulfillOrder(
        IMarketplace.Order calldata order,
        bytes calldata signature,
        uint256 nonce,
        address taker
    ) external view returns (bool canFulfill, string memory reason) {
        // Check signature
        bytes32 orderHash = _getOrderHash(order, nonce);
        address signer = ECDSA.recover(orderHash, signature);
        if (signer != order.maker) {
            return (false, "Invalid signature");
        }

        // Check timing
        if (block.timestamp < order.startTime) {
            return (false, "Order not started");
        }
        if (block.timestamp > order.endTime) {
            return (false, "Order expired");
        }

        // Check taker restriction
        if (order.taker != address(0) && order.taker != taker) {
            return (false, "Invalid taker");
        }

        // Check ownership and approval
        if (order.tokenStandard == IMarketplace.TokenStandard.ERC721) {
            IERC721 nft = IERC721(order.collection);

            // Check ownership
            try nft.ownerOf(order.tokenId) returns (address owner) {
                if (owner != order.maker) {
                    return (false, "Maker not owner");
                }
            } catch {
                return (false, "Failed to check ownership");
            }

            // Check approval
            bool isApprovedForAll = nft.isApprovedForAll(order.maker, marketplace);
            address approved = nft.getApproved(order.tokenId);
            if (!isApprovedForAll && approved != marketplace) {
                return (false, "Not approved");
            }
        } else {
            IERC1155 nft = IERC1155(order.collection);

            // Check balance
            uint256 balance = nft.balanceOf(order.maker, order.tokenId);
            if (balance < order.amount) {
                return (false, "Insufficient balance");
            }

            // Check approval
            if (!nft.isApprovedForAll(order.maker, marketplace)) {
                return (false, "Not approved");
            }
        }

        return (true, "");
    }

    /**
     * @notice Get the EIP-712 hash for an order
     * @param order The order to hash
     * @param nonce The maker's nonce
     * @return The typed data hash
     */
    function getOrderHash(IMarketplace.Order calldata order, uint256 nonce)
        external
        view
        returns (bytes32)
    {
        return _getOrderHash(order, nonce);
    }

    /**
     * @notice Get the domain separator
     * @return The EIP-712 domain separator
     */
    function domainSeparator() external view returns (bytes32) {
        return _domainSeparatorV4();
    }

    /**
     * @notice Get the current implementation version
     * @return Version string
     */
    function version() external pure returns (string memory) {
        return "1.0.0";
    }

    // =========================================================================
    // Admin Functions
    // =========================================================================

    /**
     * @notice Update the marketplace address
     * @param _marketplace New marketplace address
     */
    function setMarketplace(address _marketplace) external onlyOwner {
        marketplace = _marketplace;
    }

    // =========================================================================
    // Internal Functions
    // =========================================================================

    /**
     * @dev Authorize upgrade - only owner can upgrade
     */
    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {}

    function _getOrderHash(IMarketplace.Order calldata order, uint256 nonce)
        internal
        view
        returns (bytes32)
    {
        return _hashTypedDataV4(
            keccak256(
                abi.encode(
                    ORDER_TYPEHASH,
                    order.maker,
                    order.taker,
                    order.collection,
                    order.tokenId,
                    order.amount,
                    order.paymentToken,
                    order.price,
                    order.startTime,
                    order.endTime,
                    order.salt,
                    order.orderType,
                    order.tokenStandard,
                    nonce
                )
            )
        );
    }
}
