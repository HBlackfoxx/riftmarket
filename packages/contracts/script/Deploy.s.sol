// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {ERC1967Proxy} from "@openzeppelin/contracts/proxy/ERC1967/ERC1967Proxy.sol";

import {Marketplace} from "../src/Marketplace.sol";
import {RoyaltyEngine} from "../src/RoyaltyEngine.sol";
import {OrderValidator} from "../src/OrderValidator.sol";

/**
 * @title Deploy
 * @notice Deployment script for Riftmarket contracts (UUPS Upgradeable)
 *
 * Usage:
 *   forge script script/Deploy.s.sol --rpc-url $RPC_URL --broadcast --verify
 *
 * Environment variables:
 *   - DEPLOYER_PRIVATE_KEY: Private key for deployment
 *   - FEE_RECIPIENT: Address to receive protocol fees
 */
contract Deploy is Script {
    function run() external {
        // Get deployment parameters
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address feeRecipient = vm.envAddress("FEE_RECIPIENT");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deploying Riftmarket contracts...");
        console.log("Deployer:", deployer);
        console.log("Fee recipient:", feeRecipient);

        vm.startBroadcast(deployerPrivateKey);

        // =====================================================================
        // Deploy RoyaltyEngine
        // =====================================================================

        // Deploy implementation
        RoyaltyEngine royaltyEngineImpl = new RoyaltyEngine();
        console.log("RoyaltyEngine implementation:", address(royaltyEngineImpl));

        // Deploy proxy
        ERC1967Proxy royaltyEngineProxy = new ERC1967Proxy(
            address(royaltyEngineImpl),
            abi.encodeCall(RoyaltyEngine.initialize, (deployer))
        );
        RoyaltyEngine royaltyEngine = RoyaltyEngine(address(royaltyEngineProxy));
        console.log("RoyaltyEngine proxy:", address(royaltyEngine));

        // =====================================================================
        // Deploy Marketplace
        // =====================================================================

        // Deploy implementation
        Marketplace marketplaceImpl = new Marketplace();
        console.log("Marketplace implementation:", address(marketplaceImpl));

        // Deploy proxy
        ERC1967Proxy marketplaceProxy = new ERC1967Proxy(
            address(marketplaceImpl),
            abi.encodeCall(
                Marketplace.initialize,
                (address(royaltyEngine), feeRecipient, deployer)
            )
        );
        Marketplace marketplace = Marketplace(address(marketplaceProxy));
        console.log("Marketplace proxy:", address(marketplace));

        // =====================================================================
        // Deploy OrderValidator
        // =====================================================================

        // Deploy implementation
        OrderValidator orderValidatorImpl = new OrderValidator();
        console.log("OrderValidator implementation:", address(orderValidatorImpl));

        // Deploy proxy
        ERC1967Proxy orderValidatorProxy = new ERC1967Proxy(
            address(orderValidatorImpl),
            abi.encodeCall(
                OrderValidator.initialize, (address(marketplace), deployer)
            )
        );
        OrderValidator orderValidator = OrderValidator(address(orderValidatorProxy));
        console.log("OrderValidator proxy:", address(orderValidator));

        vm.stopBroadcast();

        // Log deployment summary
        console.log("\n========================================");
        console.log("       DEPLOYMENT SUMMARY");
        console.log("========================================");
        console.log("");
        console.log("Implementations:");
        console.log("  RoyaltyEngine:   ", address(royaltyEngineImpl));
        console.log("  Marketplace:     ", address(marketplaceImpl));
        console.log("  OrderValidator:  ", address(orderValidatorImpl));
        console.log("");
        console.log("Proxies (use these addresses):");
        console.log("  RoyaltyEngine:   ", address(royaltyEngine));
        console.log("  Marketplace:     ", address(marketplace));
        console.log("  OrderValidator:  ", address(orderValidator));
        console.log("");
        console.log("========================================\n");
    }
}

/**
 * @title DeployLocal
 * @notice Deployment script for local testing with Anvil
 */
contract DeployLocal is Script {
    function run() external {
        // Use default Anvil private key
        uint256 deployerPrivateKey =
            0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;
        address deployer = vm.addr(deployerPrivateKey);
        address feeRecipient = deployer; // Use deployer as fee recipient for local

        vm.startBroadcast(deployerPrivateKey);

        // Deploy RoyaltyEngine
        RoyaltyEngine royaltyEngineImpl = new RoyaltyEngine();
        ERC1967Proxy royaltyEngineProxy = new ERC1967Proxy(
            address(royaltyEngineImpl),
            abi.encodeCall(RoyaltyEngine.initialize, (deployer))
        );
        RoyaltyEngine royaltyEngine = RoyaltyEngine(address(royaltyEngineProxy));

        // Deploy Marketplace
        Marketplace marketplaceImpl = new Marketplace();
        ERC1967Proxy marketplaceProxy = new ERC1967Proxy(
            address(marketplaceImpl),
            abi.encodeCall(
                Marketplace.initialize,
                (address(royaltyEngine), feeRecipient, deployer)
            )
        );
        Marketplace marketplace = Marketplace(address(marketplaceProxy));

        // Deploy OrderValidator
        OrderValidator orderValidatorImpl = new OrderValidator();
        ERC1967Proxy orderValidatorProxy = new ERC1967Proxy(
            address(orderValidatorImpl),
            abi.encodeCall(OrderValidator.initialize, (address(marketplace), deployer))
        );
        OrderValidator orderValidator = OrderValidator(address(orderValidatorProxy));

        vm.stopBroadcast();

        console.log("=== Local Deployment (Anvil) ===");
        console.log("RoyaltyEngine proxy:  ", address(royaltyEngine));
        console.log("Marketplace proxy:    ", address(marketplace));
        console.log("OrderValidator proxy: ", address(orderValidator));
    }
}

/**
 * @title Upgrade
 * @notice Upgrade script for Riftmarket contracts
 *
 * Usage:
 *   forge script script/Deploy.s.sol:Upgrade --rpc-url $RPC_URL --broadcast
 *
 * Environment variables:
 *   - DEPLOYER_PRIVATE_KEY: Private key (must be owner)
 *   - MARKETPLACE_PROXY: Address of Marketplace proxy
 *   - ROYALTY_ENGINE_PROXY: Address of RoyaltyEngine proxy
 *   - ORDER_VALIDATOR_PROXY: Address of OrderValidator proxy
 */
contract Upgrade is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        // Get proxy addresses
        address marketplaceProxy = vm.envAddress("MARKETPLACE_PROXY");
        address royaltyEngineProxy = vm.envAddress("ROYALTY_ENGINE_PROXY");
        address orderValidatorProxy = vm.envAddress("ORDER_VALIDATOR_PROXY");

        console.log("Upgrading Riftmarket contracts...");

        vm.startBroadcast(deployerPrivateKey);

        // Deploy new implementations
        Marketplace newMarketplace = new Marketplace();
        RoyaltyEngine newRoyaltyEngine = new RoyaltyEngine();
        OrderValidator newOrderValidator = new OrderValidator();

        console.log("New Marketplace implementation:", address(newMarketplace));
        console.log("New RoyaltyEngine implementation:", address(newRoyaltyEngine));
        console.log("New OrderValidator implementation:", address(newOrderValidator));

        // Upgrade proxies
        Marketplace(marketplaceProxy).upgradeToAndCall(address(newMarketplace), "");
        RoyaltyEngine(royaltyEngineProxy).upgradeToAndCall(address(newRoyaltyEngine), "");
        OrderValidator(orderValidatorProxy).upgradeToAndCall(address(newOrderValidator), "");

        vm.stopBroadcast();

        console.log("\n=== Upgrade Complete ===");
        console.log("Marketplace upgraded to:    ", address(newMarketplace));
        console.log("RoyaltyEngine upgraded to:  ", address(newRoyaltyEngine));
        console.log("OrderValidator upgraded to: ", address(newOrderValidator));
    }
}
