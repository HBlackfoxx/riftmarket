// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

// Deployment script for Riftmarket bridge contracts
//
// Usage:
//   # Deploy to Sepolia
//   forge script script/DeployBridge.s.sol:DeployBridgeSepolia --rpc-url $RPC_SEPOLIA --broadcast --verify
//
//   # Deploy to Base Sepolia
//   forge script script/DeployBridge.s.sol:DeployBridgeBaseSepolia --rpc-url $RPC_BASE_SEPOLIA --broadcast --verify
//
// Environment variables:
//   - DEPLOYER_PRIVATE_KEY: Private key for deployment
//
// After deployment:
//   1. Set trusted remotes between bridges on each chain
//   2. Register collection mappings in registries

import {Script, console} from "forge-std/Script.sol";

import {ONFTBridge} from "../src/bridge/ONFTBridge.sol";
import {WrappedNFT} from "../src/bridge/WrappedNFT.sol";
import {BridgeRegistry} from "../src/bridge/BridgeRegistry.sol";

// LayerZero v2 endpoint addresses
address constant LZ_ENDPOINT_SEPOLIA = 0x6EDCE65403992e310A62460808c4b910D972f10f;
address constant LZ_ENDPOINT_BASE_SEPOLIA = 0x6EDCE65403992e310A62460808c4b910D972f10f;
address constant LZ_ENDPOINT_MAINNET = 0x1a44076050125825900e736c501f859c50fE728c;
address constant LZ_ENDPOINT_BASE = 0x1a44076050125825900e736c501f859c50fE728c;

// LayerZero v2 endpoint IDs
uint32 constant EID_SEPOLIA = 40161;
uint32 constant EID_BASE_SEPOLIA = 40245;
uint32 constant EID_ETHEREUM = 30101;
uint32 constant EID_BASE = 30184;

/**
 * @title DeployBridgeSepolia
 * @notice Deploy bridge contracts to Sepolia testnet
 */
contract DeployBridgeSepolia is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deploying Bridge to Sepolia...");
        console.log("Deployer:", deployer);

        vm.startBroadcast(deployerPrivateKey);

        // Deploy BridgeRegistry
        BridgeRegistry registry = new BridgeRegistry(deployer);
        console.log("BridgeRegistry:", address(registry));

        // Deploy ONFTBridge
        ONFTBridge bridge = new ONFTBridge(
            LZ_ENDPOINT_SEPOLIA,
            deployer,
            address(registry),
            EID_SEPOLIA
        );
        console.log("ONFTBridge:", address(bridge));

        vm.stopBroadcast();

        // Log deployment summary
        console.log("\n========================================");
        console.log("       SEPOLIA BRIDGE DEPLOYMENT");
        console.log("========================================");
        console.log("");
        console.log("Contracts:");
        console.log("  BridgeRegistry: ", address(registry));
        console.log("  ONFTBridge:     ", address(bridge));
        console.log("");
        console.log("LayerZero Config:");
        console.log("  Endpoint:       ", LZ_ENDPOINT_SEPOLIA);
        console.log("  Endpoint ID:    ", EID_SEPOLIA);
        console.log("");
        console.log("Next steps:");
        console.log("  1. Deploy to Base Sepolia");
        console.log("  2. Set trusted remotes between bridges");
        console.log("  3. Deploy WrappedNFT contracts as needed");
        console.log("  4. Register collection mappings");
        console.log("========================================\n");
    }
}

/**
 * @title DeployBridgeBaseSepolia
 * @notice Deploy bridge contracts to Base Sepolia testnet
 */
contract DeployBridgeBaseSepolia is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deploying Bridge to Base Sepolia...");
        console.log("Deployer:", deployer);

        vm.startBroadcast(deployerPrivateKey);

        // Deploy BridgeRegistry
        BridgeRegistry registry = new BridgeRegistry(deployer);
        console.log("BridgeRegistry:", address(registry));

        // Deploy ONFTBridge
        ONFTBridge bridge = new ONFTBridge(
            LZ_ENDPOINT_BASE_SEPOLIA,
            deployer,
            address(registry),
            EID_BASE_SEPOLIA
        );
        console.log("ONFTBridge:", address(bridge));

        vm.stopBroadcast();

        // Log deployment summary
        console.log("\n========================================");
        console.log("     BASE SEPOLIA BRIDGE DEPLOYMENT");
        console.log("========================================");
        console.log("");
        console.log("Contracts:");
        console.log("  BridgeRegistry: ", address(registry));
        console.log("  ONFTBridge:     ", address(bridge));
        console.log("");
        console.log("LayerZero Config:");
        console.log("  Endpoint:       ", LZ_ENDPOINT_BASE_SEPOLIA);
        console.log("  Endpoint ID:    ", EID_BASE_SEPOLIA);
        console.log("========================================\n");
    }
}

/**
 * @title DeployWrappedNFT
 * @notice Deploy a WrappedNFT contract for a specific original collection
 *
 * Usage:
 *   forge script script/DeployBridge.s.sol:DeployWrappedNFT --rpc-url $RPC_URL --broadcast
 *
 * Environment variables:
 *   - DEPLOYER_PRIVATE_KEY: Private key for deployment
 *   - BRIDGE_ADDRESS: Address of ONFTBridge on this chain
 *   - WRAPPED_NAME: Name for the wrapped NFT (e.g., "Wrapped Bored Apes")
 *   - WRAPPED_SYMBOL: Symbol for the wrapped NFT (e.g., "wBAYC")
 */
contract DeployWrappedNFT is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);
        address bridgeAddress = vm.envAddress("BRIDGE_ADDRESS");
        string memory wrappedName = vm.envString("WRAPPED_NAME");
        string memory wrappedSymbol = vm.envString("WRAPPED_SYMBOL");

        console.log("Deploying WrappedNFT...");
        console.log("Deployer:", deployer);
        console.log("Bridge:", bridgeAddress);
        console.log("Name:", wrappedName);
        console.log("Symbol:", wrappedSymbol);

        vm.startBroadcast(deployerPrivateKey);

        WrappedNFT wrappedNFT = new WrappedNFT(
            bridgeAddress,
            wrappedName,
            wrappedSymbol,
            deployer
        );

        vm.stopBroadcast();

        console.log("\n========================================");
        console.log("       WRAPPED NFT DEPLOYED");
        console.log("========================================");
        console.log("");
        console.log("WrappedNFT:", address(wrappedNFT));
        console.log("");
        console.log("Next steps:");
        console.log("  1. Register in BridgeRegistry on source chain");
        console.log("  2. Register in BridgeRegistry on this chain");
        console.log("========================================\n");
    }
}

/**
 * @title ConfigureBridgePeers
 * @notice Configure trusted peers between bridges
 *
 * Usage:
 *   forge script script/DeployBridge.s.sol:ConfigureBridgePeers --rpc-url $RPC_URL --broadcast
 *
 * Environment variables:
 *   - DEPLOYER_PRIVATE_KEY: Private key (must be bridge owner)
 *   - LOCAL_BRIDGE: Address of ONFTBridge on this chain
 *   - REMOTE_BRIDGE: Address of ONFTBridge on remote chain
 *   - REMOTE_EID: LayerZero endpoint ID of remote chain
 */
contract ConfigureBridgePeers is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address localBridge = vm.envAddress("LOCAL_BRIDGE");
        address remoteBridge = vm.envAddress("REMOTE_BRIDGE");
        uint32 remoteEid = uint32(vm.envUint("REMOTE_EID"));

        console.log("Configuring bridge peer...");
        console.log("Local bridge:", localBridge);
        console.log("Remote bridge:", remoteBridge);
        console.log("Remote EID:", remoteEid);

        vm.startBroadcast(deployerPrivateKey);

        // Set peer (trust the remote bridge)
        ONFTBridge(localBridge).setPeer(
            remoteEid,
            bytes32(uint256(uint160(remoteBridge)))
        );

        vm.stopBroadcast();

        console.log("\nPeer configured successfully!");
        console.log("Local bridge now trusts remote bridge for EID:", remoteEid);
    }
}

/**
 * @title RegisterCollectionMapping
 * @notice Register a collection mapping in BridgeRegistry
 *
 * Usage:
 *   forge script script/DeployBridge.s.sol:RegisterCollectionMapping --rpc-url $RPC_URL --broadcast
 *
 * Environment variables:
 *   - DEPLOYER_PRIVATE_KEY: Private key (must be registry owner)
 *   - REGISTRY_ADDRESS: Address of BridgeRegistry
 *   - ORIGINAL_COLLECTION: Address of original NFT collection
 *   - REMOTE_EID: LayerZero endpoint ID where wrapped collection exists
 *   - WRAPPED_COLLECTION: Address of WrappedNFT on remote chain
 */
contract RegisterCollectionMapping is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address registryAddress = vm.envAddress("REGISTRY_ADDRESS");
        address originalCollection = vm.envAddress("ORIGINAL_COLLECTION");
        uint32 remoteEid = uint32(vm.envUint("REMOTE_EID"));
        address wrappedCollection = vm.envAddress("WRAPPED_COLLECTION");

        console.log("Registering collection mapping...");
        console.log("Registry:", registryAddress);
        console.log("Original collection:", originalCollection);
        console.log("Remote EID:", remoteEid);
        console.log("Wrapped collection:", wrappedCollection);

        vm.startBroadcast(deployerPrivateKey);

        BridgeRegistry(registryAddress).registerCollection(
            originalCollection,
            remoteEid,
            wrappedCollection
        );

        vm.stopBroadcast();

        console.log("\nCollection registered successfully!");
    }
}

/**
 * @title DeployBridgeLocal
 * @notice Deploy bridge contracts for local testing with Anvil
 */
contract DeployBridgeLocal is Script {
    function run() external {
        // Use default Anvil private key
        uint256 deployerPrivateKey =
            0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80;
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deploying Bridge locally (Anvil)...");

        vm.startBroadcast(deployerPrivateKey);

        // For local testing, we use a mock endpoint address
        address mockEndpoint = address(0xE0E0E0);

        // Deploy source chain components (simulated Ethereum)
        BridgeRegistry srcRegistry = new BridgeRegistry(deployer);
        ONFTBridge srcBridge = new ONFTBridge(
            mockEndpoint,
            deployer,
            address(srcRegistry),
            EID_ETHEREUM
        );

        // Deploy destination chain components (simulated Base)
        BridgeRegistry dstRegistry = new BridgeRegistry(deployer);
        ONFTBridge dstBridge = new ONFTBridge(
            mockEndpoint,
            deployer,
            address(dstRegistry),
            EID_BASE
        );

        // Deploy a sample WrappedNFT
        WrappedNFT wrappedNFT = new WrappedNFT(
            address(dstBridge),
            "Wrapped Test NFT",
            "wTEST",
            deployer
        );

        vm.stopBroadcast();

        console.log("\n=== Local Bridge Deployment (Anvil) ===");
        console.log("Source Chain (Ethereum simulation):");
        console.log("  BridgeRegistry: ", address(srcRegistry));
        console.log("  ONFTBridge:     ", address(srcBridge));
        console.log("");
        console.log("Destination Chain (Base simulation):");
        console.log("  BridgeRegistry: ", address(dstRegistry));
        console.log("  ONFTBridge:     ", address(dstBridge));
        console.log("  WrappedNFT:     ", address(wrappedNFT));
    }
}
