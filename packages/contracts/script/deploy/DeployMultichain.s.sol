// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {ONFTBridge} from "../../src/bridge/ONFTBridge.sol";
import {WrappedNFT} from "../../src/bridge/WrappedNFT.sol";
import {BridgeRegistry} from "../../src/bridge/BridgeRegistry.sol";
import {Marketplace} from "../../src/Marketplace.sol";
import {RoyaltyEngine} from "../../src/RoyaltyEngine.sol";

// =============================================================================
// Chain Configuration
// =============================================================================

// LayerZero v2 Endpoints - Testnet
address constant LZ_ENDPOINT_SEPOLIA = 0x6EDCE65403992e310A62460808c4b910D972f10f;
address constant LZ_ENDPOINT_BASE_SEPOLIA = 0x6EDCE65403992e310A62460808c4b910D972f10f;
address constant LZ_ENDPOINT_ARBITRUM_SEPOLIA = 0x6EDCE65403992e310A62460808c4b910D972f10f;

// LayerZero v2 Endpoints - Mainnet
address constant LZ_ENDPOINT_ETHEREUM = 0x1a44076050125825900e736c501f859c50fE728c;
address constant LZ_ENDPOINT_BASE = 0x1a44076050125825900e736c501f859c50fE728c;
address constant LZ_ENDPOINT_ARBITRUM = 0x1a44076050125825900e736c501f859c50fE728c;
address constant LZ_ENDPOINT_OPTIMISM = 0x1a44076050125825900e736c501f859c50fE728c;

// LayerZero v2 Endpoint IDs - Testnet
uint32 constant EID_SEPOLIA = 40161;
uint32 constant EID_BASE_SEPOLIA = 40245;
uint32 constant EID_ARBITRUM_SEPOLIA = 40231;

// LayerZero v2 Endpoint IDs - Mainnet
uint32 constant EID_ETHEREUM = 30101;
uint32 constant EID_BASE = 30184;
uint32 constant EID_ARBITRUM = 30110;
uint32 constant EID_OPTIMISM = 30111;

// =============================================================================
// Deployment Result Struct
// =============================================================================

struct DeploymentResult {
    address bridge;
    address registry;
    address marketplace;
    address royaltyEngine;
    uint32 eid;
    string chainName;
}

// =============================================================================
// Base Deployer - Shared Logic
// =============================================================================

abstract contract BaseDeployer is Script {
    function _deploy(
        address lzEndpoint,
        uint32 localEid,
        string memory chainName
    ) internal returns (DeploymentResult memory result) {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("========================================");
        console.log("Deploying to:", chainName);
        console.log("Deployer:", deployer);
        console.log("LZ Endpoint:", lzEndpoint);
        console.log("LZ EID:", localEid);
        console.log("========================================");

        vm.startBroadcast(deployerPrivateKey);

        // Deploy RoyaltyEngine
        RoyaltyEngine royaltyEngine = new RoyaltyEngine();
        royaltyEngine.initialize(deployer);
        console.log("RoyaltyEngine:", address(royaltyEngine));

        // Deploy Marketplace
        Marketplace marketplace = new Marketplace();
        marketplace.initialize(deployer, address(royaltyEngine), deployer);
        console.log("Marketplace:", address(marketplace));

        // Deploy BridgeRegistry
        BridgeRegistry registry = new BridgeRegistry(deployer);
        console.log("BridgeRegistry:", address(registry));

        // Deploy ONFTBridge
        ONFTBridge bridge = new ONFTBridge(
            lzEndpoint,
            deployer,
            address(registry),
            localEid
        );
        console.log("ONFTBridge:", address(bridge));

        vm.stopBroadcast();

        result = DeploymentResult({
            bridge: address(bridge),
            registry: address(registry),
            marketplace: address(marketplace),
            royaltyEngine: address(royaltyEngine),
            eid: localEid,
            chainName: chainName
        });

        _logResult(result);
    }

    function _logResult(DeploymentResult memory result) internal pure {
        console.log("");
        console.log("--- Deployment Complete ---");
        console.log("Chain:", result.chainName);
        console.log("Bridge:", result.bridge);
        console.log("Registry:", result.registry);
        console.log("Marketplace:", result.marketplace);
        console.log("RoyaltyEngine:", result.royaltyEngine);
        console.log("EID:", result.eid);
        console.log("---------------------------");
    }
}

// =============================================================================
// Testnet Deployments
// =============================================================================

/**
 * @title DeploySepolia
 * @notice Deploy all contracts to Sepolia
 * @dev Run: forge script script/deploy/DeployMultichain.s.sol:DeploySepolia --rpc-url $RPC_SEPOLIA --broadcast --verify
 */
contract DeploySepolia is BaseDeployer {
    function run() external returns (DeploymentResult memory) {
        return _deploy(LZ_ENDPOINT_SEPOLIA, EID_SEPOLIA, "Sepolia");
    }
}

/**
 * @title DeployBaseSepolia
 * @notice Deploy all contracts to Base Sepolia
 * @dev Run: forge script script/deploy/DeployMultichain.s.sol:DeployBaseSepolia --rpc-url $RPC_BASE_SEPOLIA --broadcast --verify
 */
contract DeployBaseSepolia is BaseDeployer {
    function run() external returns (DeploymentResult memory) {
        return _deploy(LZ_ENDPOINT_BASE_SEPOLIA, EID_BASE_SEPOLIA, "Base Sepolia");
    }
}

/**
 * @title DeployArbitrumSepolia
 * @notice Deploy all contracts to Arbitrum Sepolia
 * @dev Run: forge script script/deploy/DeployMultichain.s.sol:DeployArbitrumSepolia --rpc-url $RPC_ARBITRUM_SEPOLIA --broadcast --verify
 */
contract DeployArbitrumSepolia is BaseDeployer {
    function run() external returns (DeploymentResult memory) {
        return _deploy(LZ_ENDPOINT_ARBITRUM_SEPOLIA, EID_ARBITRUM_SEPOLIA, "Arbitrum Sepolia");
    }
}

// =============================================================================
// Mainnet Deployments
// =============================================================================

/**
 * @title DeployEthereum
 * @notice Deploy all contracts to Ethereum Mainnet
 * @dev Run: forge script script/deploy/DeployMultichain.s.sol:DeployEthereum --rpc-url $RPC_ETHEREUM --broadcast --verify
 */
contract DeployEthereum is BaseDeployer {
    function run() external returns (DeploymentResult memory) {
        return _deploy(LZ_ENDPOINT_ETHEREUM, EID_ETHEREUM, "Ethereum");
    }
}

/**
 * @title DeployBase
 * @notice Deploy all contracts to Base Mainnet
 * @dev Run: forge script script/deploy/DeployMultichain.s.sol:DeployBase --rpc-url $RPC_BASE --broadcast --verify
 */
contract DeployBase is BaseDeployer {
    function run() external returns (DeploymentResult memory) {
        return _deploy(LZ_ENDPOINT_BASE, EID_BASE, "Base");
    }
}

/**
 * @title DeployArbitrum
 * @notice Deploy all contracts to Arbitrum One
 * @dev Run: forge script script/deploy/DeployMultichain.s.sol:DeployArbitrum --rpc-url $RPC_ARBITRUM --broadcast --verify
 */
contract DeployArbitrum is BaseDeployer {
    function run() external returns (DeploymentResult memory) {
        return _deploy(LZ_ENDPOINT_ARBITRUM, EID_ARBITRUM, "Arbitrum");
    }
}

/**
 * @title DeployOptimism
 * @notice Deploy all contracts to Optimism
 * @dev Run: forge script script/deploy/DeployMultichain.s.sol:DeployOptimism --rpc-url $RPC_OPTIMISM --broadcast --verify
 */
contract DeployOptimism is BaseDeployer {
    function run() external returns (DeploymentResult memory) {
        return _deploy(LZ_ENDPOINT_OPTIMISM, EID_OPTIMISM, "Optimism");
    }
}
