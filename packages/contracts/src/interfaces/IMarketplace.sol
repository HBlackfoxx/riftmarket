// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

/**
 * @title IMarketplace
 * @notice Interface for the Riftmarket marketplace contract
 */
interface IMarketplace {
    // =========================================================================
    // Enums
    // =========================================================================

    enum OrderType {
        FIXED_PRICE, // Standard fixed price listing
        DUTCH_AUCTION, // Descending price auction
        ENGLISH_AUCTION // Ascending price auction (requires separate bid contract)
    }

    enum TokenStandard {
        ERC721,
        ERC1155
    }

    // =========================================================================
    // Structs
    // =========================================================================

    struct Order {
        address maker; // Order creator
        address taker; // Specific buyer (address(0) for any)
        address collection; // NFT contract address
        uint256 tokenId; // Token ID
        uint256 amount; // Amount (1 for ERC721, variable for ERC1155)
        address paymentToken; // Payment token (address(0) for ETH)
        uint256 price; // Price in payment token units
        uint256 startTime; // Order start timestamp
        uint256 endTime; // Order end timestamp
        uint256 salt; // Random salt for uniqueness
        OrderType orderType; // Type of order
        TokenStandard tokenStandard; // ERC721 or ERC1155
    }

    struct OrderStatus {
        bool isValidated; // Whether order signature is validated
        bool isCancelled; // Whether order is cancelled
        uint256 filledAmount; // Amount filled (for ERC1155 partial fills)
    }

    // =========================================================================
    // Events
    // =========================================================================

    event OrderCreated(
        bytes32 indexed orderHash,
        address indexed maker,
        address indexed collection,
        uint256 tokenId,
        uint256 price,
        address paymentToken,
        uint256 startTime,
        uint256 endTime
    );

    event OrderFulfilled(
        bytes32 indexed orderHash,
        address indexed maker,
        address indexed taker,
        address collection,
        uint256 tokenId,
        uint256 amount,
        uint256 price,
        address paymentToken
    );

    event OrderCancelled(bytes32 indexed orderHash, address indexed maker);

    event RoyaltyPaid(
        address indexed collection,
        uint256 indexed tokenId,
        address indexed receiver,
        uint256 amount
    );

    // =========================================================================
    // Errors
    // =========================================================================

    error InvalidSignature();
    error OrderExpired();
    error OrderNotStarted();
    error OrderIsCancelled();
    error OrderAlreadyFilled();
    error InvalidPrice();
    error InsufficientPayment();
    error InvalidTaker();
    error TransferFailed();
    error NotTokenOwner();
    error NotApproved();

    // =========================================================================
    // Functions
    // =========================================================================

    /**
     * @notice Fulfill a signed order (buy NFT)
     * @param order The order to fulfill
     * @param signature EIP-712 signature from maker
     */
    function fulfillOrder(Order calldata order, bytes calldata signature) external payable;

    /**
     * @notice Cancel an order
     * @param order The order to cancel
     */
    function cancelOrder(Order calldata order) external;

    /**
     * @notice Cancel multiple orders
     * @param orders Array of orders to cancel
     */
    function cancelOrders(Order[] calldata orders) external;

    /**
     * @notice Increment maker nonce to cancel all existing orders
     */
    function incrementNonce() external;

    /**
     * @notice Get order hash
     * @param order The order to hash
     * @return The EIP-712 typed data hash
     */
    function getOrderHash(Order calldata order) external view returns (bytes32);

    /**
     * @notice Check if an order is valid and can be fulfilled
     * @param order The order to check
     * @param signature EIP-712 signature from maker
     * @return isValid Whether the order is valid
     */
    function validateOrder(
        Order calldata order,
        bytes calldata signature
    ) external view returns (bool isValid);

    /**
     * @notice Get order status
     * @param orderHash The order hash
     * @return status The order status
     */
    function getOrderStatus(bytes32 orderHash) external view returns (OrderStatus memory status);

    /**
     * @notice Get maker nonce
     * @param maker The maker address
     * @return The current nonce
     */
    function getNonce(address maker) external view returns (uint256);
}
