// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC165} from "@openzeppelin/contracts/utils/introspection/IERC165.sol";
import {IERC2981} from "@openzeppelin/contracts/interfaces/IERC2981.sol";

import {Initializable} from "@openzeppelin/contracts-upgradeable/proxy/utils/Initializable.sol";
import {UUPSUpgradeable} from "@openzeppelin/contracts-upgradeable/proxy/utils/UUPSUpgradeable.sol";
import {OwnableUpgradeable} from "@openzeppelin/contracts-upgradeable/access/OwnableUpgradeable.sol";

import {IRoyaltyEngine} from "./interfaces/IRoyaltyEngine.sol";

/**
 * @title RoyaltyEngine
 * @author Riftmarket
 * @notice Handles royalty calculations and distribution
 * @dev Supports EIP-2981 and fallback to admin-set royalties
 *      Uses UUPS proxy pattern for upgradeability
 */
contract RoyaltyEngine is IRoyaltyEngine, Initializable, UUPSUpgradeable, OwnableUpgradeable {
    // =========================================================================
    // Constants
    // =========================================================================

    /// @notice Maximum royalty percentage (10%)
    uint256 public constant MAX_ROYALTY_BPS = 1000;

    /// @notice Basis points denominator
    uint256 public constant BPS_DENOMINATOR = 10_000;

    /// @notice EIP-2981 interface ID
    bytes4 private constant _INTERFACE_ID_ERC2981 = 0x2a55205a;

    // =========================================================================
    // State Variables
    // =========================================================================

    struct DefaultRoyalty {
        address receiver;
        uint96 feeBps;
    }

    /// @notice Default royalties for collections without EIP-2981
    mapping(address => DefaultRoyalty) private _defaultRoyalties;

    /// @notice Cached EIP-2981 support status
    mapping(address => bool) private _supportsEIP2981Cache;
    mapping(address => bool) private _eip2981Checked;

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
     * @notice Initialize the royalty engine contract
     * @param _owner Address of the contract owner
     */
    function initialize(address _owner) external initializer {
        __Ownable_init(_owner);
    }

    // =========================================================================
    // External Functions
    // =========================================================================

    /**
     * @inheritdoc IRoyaltyEngine
     */
    function getRoyaltyInfo(address collection, uint256 tokenId, uint256 salePrice)
        external
        view
        returns (address receiver, uint256 royaltyAmount)
    {
        // Try EIP-2981 first
        if (_checkEIP2981Support(collection)) {
            try IERC2981(collection).royaltyInfo(tokenId, salePrice) returns (
                address _receiver, uint256 _amount
            ) {
                // Cap royalty at max
                uint256 maxAmount = (salePrice * MAX_ROYALTY_BPS) / BPS_DENOMINATOR;
                if (_amount > maxAmount) {
                    _amount = maxAmount;
                }
                return (_receiver, _amount);
            } catch {
                // Fall through to default
            }
        }

        // Use default royalty
        DefaultRoyalty memory defaultRoyalty = _defaultRoyalties[collection];
        if (defaultRoyalty.receiver != address(0)) {
            royaltyAmount = (salePrice * defaultRoyalty.feeBps) / BPS_DENOMINATOR;
            return (defaultRoyalty.receiver, royaltyAmount);
        }

        // No royalty
        return (address(0), 0);
    }

    /**
     * @inheritdoc IRoyaltyEngine
     */
    function getMultipleRoyalties(address collection, uint256 tokenId, uint256 salePrice)
        external
        view
        returns (RoyaltyInfo[] memory royalties)
    {
        // For now, we only support single royalty receiver
        // This can be extended to support split royalties in the future
        (address receiver, uint256 amount) = this.getRoyaltyInfo(collection, tokenId, salePrice);

        if (receiver == address(0) || amount == 0) {
            return new RoyaltyInfo[](0);
        }

        royalties = new RoyaltyInfo[](1);
        royalties[0] = RoyaltyInfo({receiver: receiver, amount: amount});
        return royalties;
    }

    /**
     * @inheritdoc IRoyaltyEngine
     */
    function setDefaultRoyalty(address collection, address receiver, uint96 feeBps)
        external
        onlyOwner
    {
        if (receiver == address(0)) revert ZeroAddress();
        if (feeBps > MAX_ROYALTY_BPS) revert RoyaltyTooHigh();

        _defaultRoyalties[collection] = DefaultRoyalty({receiver: receiver, feeBps: feeBps});

        emit DefaultRoyaltySet(collection, receiver, feeBps);
    }

    /**
     * @inheritdoc IRoyaltyEngine
     */
    function supportsEIP2981(address collection) external view returns (bool) {
        return _checkEIP2981Support(collection);
    }

    /**
     * @notice Get the current implementation version
     * @return Version string
     */
    function version() external pure returns (string memory) {
        return "1.0.0";
    }

    // =========================================================================
    // Public Functions
    // =========================================================================

    /**
     * @notice Cache EIP-2981 support status for a collection
     * @param collection The collection address
     */
    function cacheEIP2981Support(address collection) external {
        bool supported = false;
        try IERC165(collection).supportsInterface(_INTERFACE_ID_ERC2981) returns (bool _supported) {
            supported = _supported;
        } catch {
            supported = false;
        }

        _eip2981Checked[collection] = true;
        _supportsEIP2981Cache[collection] = supported;
    }

    /**
     * @notice Get default royalty for a collection
     * @param collection The collection address
     */
    function getDefaultRoyalty(address collection)
        external
        view
        returns (address receiver, uint96 feeBps)
    {
        DefaultRoyalty memory royalty = _defaultRoyalties[collection];
        return (royalty.receiver, royalty.feeBps);
    }

    // =========================================================================
    // Internal Functions
    // =========================================================================

    /**
     * @dev Authorize upgrade - only owner can upgrade
     */
    function _authorizeUpgrade(address newImplementation) internal override onlyOwner {}

    function _checkEIP2981Support(address collection) internal view returns (bool) {
        // Check cache first
        if (_eip2981Checked[collection]) {
            return _supportsEIP2981Cache[collection];
        }

        // Check interface support
        try IERC165(collection).supportsInterface(_INTERFACE_ID_ERC2981) returns (bool supported) {
            return supported;
        } catch {
            return false;
        }
    }
}
