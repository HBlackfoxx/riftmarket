// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {IERC1155} from "@openzeppelin/contracts/token/ERC1155/IERC1155.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";
import {EIP712Upgradeable} from "@openzeppelin/contracts-upgradeable/utils/cryptography/EIP712Upgradeable.sol";
import {ECDSA} from "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";

import {IMarketplace} from "./interfaces/IMarketplace.sol";
import {IRoyaltyEngine} from "./interfaces/IRoyaltyEngine.sol";

/**
 * @title Marketplace
 * @author Riftmarket
 * @notice Main marketplace contract for trading NFTs
 * @dev Implements EIP-712 signed orders for gasless listings
 *      Uses UUPS proxy pattern for upgradeability
 */
contract Marketplace is
    IMarketplace,
    Initializable,
    UUPSUpgradeable,
    OwnableUpgradeable,
    ReentrancyGuard,
    EIP712Upgradeable
{
    using SafeERC20 for IERC20;

    // =========================================================================
    // Constants
    // =========================================================================

    bytes32 public constant ORDER_TYPEHASH = keccak256(
        "Order(address maker,address taker,address collection,uint256 tokenId,uint256 amount,address paymentToken,uint256 price,uint256 startTime,uint256 endTime,uint256 salt,uint8 orderType,uint8 tokenStandard,uint256 nonce)"
    );

    uint256 public constant PROTOCOL_FEE_BPS = 250; // 2.5%
    uint256 public constant BPS_DENOMINATOR = 10_000;

    // =========================================================================
    // State Variables
    // =========================================================================

    /// @notice Royalty engine for calculating royalties
    IRoyaltyEngine public royaltyEngine;

    /// @notice Protocol fee recipient
    address public feeRecipient;

    /// @notice Order status by order hash
    mapping(bytes32 => OrderStatus) private _orderStatus;

    /// @notice Maker nonce for bulk cancellation
    mapping(address => uint256) private _nonces;

    /// @dev Gap for future storage variables
    uint256[50] private __gap;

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
     * @notice Initialize the marketplace contract
     * @param _royaltyEngine Address of the royalty engine
     * @param _feeRecipient Address to receive protocol fees
     * @param _owner Address of the contract owner
     */
    function initialize(
        address _royaltyEngine,
        address _feeRecipient,
        address _owner
    ) external initializer {
        __Ownable_init(_owner);
        __EIP712_init("Riftmarket", "1");

        royaltyEngine = IRoyaltyEngine(_royaltyEngine);
        feeRecipient = _feeRecipient;
    }

    // =========================================================================
    // External Functions
    // =========================================================================

    /**
     * @inheritdoc IMarketplace
     */
    function fulfillOrder(Order calldata order, bytes calldata signature)
        external
        payable
        nonReentrant
    {
        // Validate order
        bytes32 orderHash = _getOrderHash(order);
        _validateOrderForFulfillment(order, orderHash, signature);

        // Mark as filled
        _orderStatus[orderHash].filledAmount = order.amount;

        // Calculate fees
        uint256 protocolFee = (order.price * PROTOCOL_FEE_BPS) / BPS_DENOMINATOR;
        (address royaltyReceiver, uint256 royaltyAmount) =
            royaltyEngine.getRoyaltyInfo(order.collection, order.tokenId, order.price);

        uint256 sellerProceeds = order.price - protocolFee - royaltyAmount;

        // Handle payment
        if (order.paymentToken == address(0)) {
            // ETH payment
            if (msg.value < order.price) revert InsufficientPayment();

            // Transfer proceeds to seller
            _transferETH(order.maker, sellerProceeds);

            // Transfer protocol fee
            _transferETH(feeRecipient, protocolFee);

            // Transfer royalty
            if (royaltyAmount > 0 && royaltyReceiver != address(0)) {
                _transferETH(royaltyReceiver, royaltyAmount);
                emit RoyaltyPaid(order.collection, order.tokenId, royaltyReceiver, royaltyAmount);
            }

            // Refund excess
            uint256 excess = msg.value - order.price;
            if (excess > 0) {
                _transferETH(msg.sender, excess);
            }
        } else {
            // ERC20 payment
            IERC20 paymentToken = IERC20(order.paymentToken);

            // Transfer from buyer to seller
            paymentToken.safeTransferFrom(msg.sender, order.maker, sellerProceeds);

            // Transfer protocol fee
            paymentToken.safeTransferFrom(msg.sender, feeRecipient, protocolFee);

            // Transfer royalty
            if (royaltyAmount > 0 && royaltyReceiver != address(0)) {
                paymentToken.safeTransferFrom(msg.sender, royaltyReceiver, royaltyAmount);
                emit RoyaltyPaid(order.collection, order.tokenId, royaltyReceiver, royaltyAmount);
            }
        }

        // Transfer NFT
        if (order.tokenStandard == TokenStandard.ERC721) {
            IERC721(order.collection).safeTransferFrom(order.maker, msg.sender, order.tokenId);
        } else {
            IERC1155(order.collection).safeTransferFrom(
                order.maker, msg.sender, order.tokenId, order.amount, ""
            );
        }

        emit OrderFulfilled(
            orderHash,
            order.maker,
            msg.sender,
            order.collection,
            order.tokenId,
            order.amount,
            order.price,
            order.paymentToken
        );
    }

    /**
     * @inheritdoc IMarketplace
     */
    function cancelOrder(Order calldata order) external {
        if (msg.sender != order.maker) revert InvalidSignature();

        bytes32 orderHash = _getOrderHash(order);
        _orderStatus[orderHash].isCancelled = true;

        emit OrderCancelled(orderHash, msg.sender);
    }

    /**
     * @inheritdoc IMarketplace
     */
    function cancelOrders(Order[] calldata orders) external {
        for (uint256 i = 0; i < orders.length; i++) {
            if (msg.sender != orders[i].maker) revert InvalidSignature();

            bytes32 orderHash = _getOrderHash(orders[i]);
            _orderStatus[orderHash].isCancelled = true;

            emit OrderCancelled(orderHash, msg.sender);
        }
    }

    /**
     * @inheritdoc IMarketplace
     */
    function incrementNonce() external {
        _nonces[msg.sender]++;
    }

    // =========================================================================
    // View Functions
    // =========================================================================

    /**
     * @inheritdoc IMarketplace
     */
    function getOrderHash(Order calldata order) external view returns (bytes32) {
        return _getOrderHash(order);
    }

    /**
     * @inheritdoc IMarketplace
     */
    function validateOrder(Order calldata order, bytes calldata signature)
        external
        view
        returns (bool)
    {
        bytes32 orderHash = _getOrderHash(order);
        return _isValidOrder(order, orderHash, signature);
    }

    /**
     * @inheritdoc IMarketplace
     */
    function getOrderStatus(bytes32 orderHash) external view returns (OrderStatus memory) {
        return _orderStatus[orderHash];
    }

    /**
     * @inheritdoc IMarketplace
     */
    function getNonce(address maker) external view returns (uint256) {
        return _nonces[maker];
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
     * @notice Update the royalty engine
     * @param _royaltyEngine New royalty engine address
     */
    function setRoyaltyEngine(address _royaltyEngine) external onlyOwner {
        royaltyEngine = IRoyaltyEngine(_royaltyEngine);
    }

    /**
     * @notice Update the fee recipient
     * @param _feeRecipient New fee recipient address
     */
    function setFeeRecipient(address _feeRecipient) external onlyOwner {
        feeRecipient = _feeRecipient;
    }

    // =========================================================================
    // Internal Functions
    // =========================================================================

    /**
     * @dev Authorize upgrade - only owner can upgrade
     */
    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {}

    function _getOrderHash(Order calldata order) internal view returns (bytes32) {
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
                    _nonces[order.maker]
                )
            )
        );
    }

    function _validateOrderForFulfillment(
        Order calldata order,
        bytes32 orderHash,
        bytes calldata signature
    ) internal view {
        // Check order is valid
        if (!_isValidOrder(order, orderHash, signature)) {
            revert InvalidSignature();
        }

        // Check order not cancelled or filled
        OrderStatus storage status = _orderStatus[orderHash];
        if (status.isCancelled) revert OrderIsCancelled();
        if (status.filledAmount >= order.amount) revert OrderAlreadyFilled();

        // Check timing
        if (block.timestamp < order.startTime) revert OrderNotStarted();
        if (block.timestamp > order.endTime) revert OrderExpired();

        // Check taker
        if (order.taker != address(0) && order.taker != msg.sender) {
            revert InvalidTaker();
        }

        // Check maker still owns and has approved
        if (order.tokenStandard == TokenStandard.ERC721) {
            IERC721 nft = IERC721(order.collection);
            if (nft.ownerOf(order.tokenId) != order.maker) revert NotTokenOwner();
            if (!nft.isApprovedForAll(order.maker, address(this))) {
                if (nft.getApproved(order.tokenId) != address(this)) {
                    revert NotApproved();
                }
            }
        } else {
            IERC1155 nft = IERC1155(order.collection);
            if (nft.balanceOf(order.maker, order.tokenId) < order.amount) revert NotTokenOwner();
            if (!nft.isApprovedForAll(order.maker, address(this))) revert NotApproved();
        }
    }

    function _isValidOrder(Order calldata order, bytes32 orderHash, bytes calldata signature)
        internal
        view
        returns (bool)
    {
        // Recover signer
        address signer = ECDSA.recover(orderHash, signature);

        // Check signer is maker
        return signer == order.maker;
    }

    function _transferETH(address to, uint256 amount) internal {
        (bool success,) = to.call{value: amount}("");
        if (!success) revert TransferFailed();
    }
}
