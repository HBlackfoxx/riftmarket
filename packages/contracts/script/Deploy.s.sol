// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {Marketplace} from "../src/Marketplace.sol";
import {RoyaltyEngine} from "../src/RoyaltyEngine.sol";
import {OrderValidator} from "../src/OrderValidator.sol";

/**
 * @title Deploy
 * @notice Deployment script for Riftmarket contracts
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

        console.log("Deploying Riftmarket contracts...");
        console.log("Fee recipient:", feeRecipient);

        vm.startBroadcast(deployerPrivateKey);

        // Deploy RoyaltyEngine first
        RoyaltyEngine royaltyEngine = new RoyaltyEngine();
        console.log("RoyaltyEngine deployed at:", address(royaltyEngine));

        // Deploy Marketplace
        Marketplace marketplace = new Marketplace(address(royaltyEngine), feeRecipient);
        console.log("Marketplace deployed at:", address(marketplace));

        // Deploy OrderValidator
        OrderValidator orderValidator = new OrderValidator(address(marketplace));
        console.log("OrderValidator deployed at:", address(orderValidator));

        vm.stopBroadcast();

        // Log deployment summary
        console.log("\n=== Deployment Summary ===");
        console.log("RoyaltyEngine:", address(royaltyEngine));
        console.log("Marketplace:", address(marketplace));
        console.log("OrderValidator:", address(orderValidator));
        console.log("==========================\n");
    }
}

/**
 * @title DeployLocal
 * @notice Deployment script for local testing with Anvil
 */
contract DeployLocal is Script {
    function run() external {
        // Use default Anvil private key
        uint256 deployerPrivateKey = 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;
        address feeRecipient = 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266; // Anvil account 0

        vm.startBroadcast(deployerPrivateKey);

        RoyaltyEngine royaltyEngine = new RoyaltyEngine();
        Marketplace marketplace = new Marketplace(address(royaltyEngine), feeRecipient);
        OrderValidator orderValidator = new OrderValidator(address(marketplace));

        vm.stopBroadcast();

        console.log("=== Local Deployment ===");
        console.log("RoyaltyEngine:", address(royaltyEngine));
        console.log("Marketplace:", address(marketplace));
        console.log("OrderValidator:", address(orderValidator));
    }
}
