// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script, console} from "forge-std/Script.sol";
import {ONFTBridge} from "../../src/bridge/ONFTBridge.sol";

// LayerZero v2 Endpoint IDs - Testnet
uint32 constant EID_SEPOLIA = 40161;
uint32 constant EID_BASE_SEPOLIA = 40245;
uint32 constant EID_ARBITRUM_SEPOLIA = 40231;

// LayerZero v2 Endpoint IDs - Mainnet
uint32 constant EID_ETHEREUM = 30101;
uint32 constant EID_BASE = 30184;
uint32 constant EID_ARBITRUM = 30110;
uint32 constant EID_OPTIMISM = 30111;

/**
 * @title ConfigurePeersTestnet
 * @notice Configure bridge peers between testnet chains
 * @dev Run after deploying bridges to all testnet chains
 *
 * Usage:
 *   Set environment variables with deployed bridge addresses:
 *     BRIDGE_SEPOLIA=0x...
 *     BRIDGE_BASE_SEPOLIA=0x...
 *     BRIDGE_ARBITRUM_SEPOLIA=0x... (optional)
 *
 *   Run on each chain:
 *     forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersTestnet \
 *       --rpc-url $RPC_SEPOLIA --broadcast
 *     forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersTestnet \
 *       --rpc-url $RPC_BASE_SEPOLIA --broadcast
 */
contract ConfigurePeersTestnet is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        // Get deployed bridge addresses from environment
        address bridgeSepolia = vm.envAddress("BRIDGE_SEPOLIA");
        address bridgeBaseSepolia = vm.envAddress("BRIDGE_BASE_SEPOLIA");

        // Optional: Arbitrum Sepolia
        address bridgeArbitrumSepolia;
        try vm.envAddress("BRIDGE_ARBITRUM_SEPOLIA") returns (address addr) {
            bridgeArbitrumSepolia = addr;
        } catch {}

        console.log("========================================");
        console.log("Configuring Testnet Peers");
        console.log("========================================");
        console.log("Sepolia Bridge:", bridgeSepolia);
        console.log("Base Sepolia Bridge:", bridgeBaseSepolia);
        if (bridgeArbitrumSepolia != address(0)) {
            console.log("Arbitrum Sepolia Bridge:", bridgeArbitrumSepolia);
        }

        vm.startBroadcast(deployerPrivateKey);

        // Try to configure each bridge (will only work on the chain we're connected to)
        _tryConfigurePeers(
            bridgeSepolia,
            EID_SEPOLIA,
            bridgeBaseSepolia,
            EID_BASE_SEPOLIA,
            bridgeArbitrumSepolia,
            EID_ARBITRUM_SEPOLIA
        );

        _tryConfigurePeers(
            bridgeBaseSepolia,
            EID_BASE_SEPOLIA,
            bridgeSepolia,
            EID_SEPOLIA,
            bridgeArbitrumSepolia,
            EID_ARBITRUM_SEPOLIA
        );

        if (bridgeArbitrumSepolia != address(0)) {
            _tryConfigurePeers(
                bridgeArbitrumSepolia,
                EID_ARBITRUM_SEPOLIA,
                bridgeSepolia,
                EID_SEPOLIA,
                bridgeBaseSepolia,
                EID_BASE_SEPOLIA
            );
        }

        vm.stopBroadcast();

        console.log("========================================");
        console.log("Peer configuration complete!");
        console.log("========================================");
    }

    function _tryConfigurePeers(
        address localBridge,
        uint32 localEid,
        address peer1,
        uint32 peer1Eid,
        address peer2,
        uint32 peer2Eid
    ) internal {
        // Try to call the bridge - will revert if we're not on the right chain
        try ONFTBridge(localBridge).localEid() returns (uint32 eid) {
            if (eid == localEid) {
                console.log("Configuring peers for EID:", localEid);
                ONFTBridge bridge = ONFTBridge(localBridge);

                // Set peer 1
                bridge.setPeer(peer1Eid, bytes32(uint256(uint160(peer1))));
                console.log("  Set peer", peer1Eid, "->", peer1);

                // Set peer 2 if provided
                if (peer2 != address(0)) {
                    bridge.setPeer(peer2Eid, bytes32(uint256(uint160(peer2))));
                    console.log("  Set peer", peer2Eid, "->", peer2);
                }
            }
        } catch {}
    }
}

/**
 * @title ConfigurePeersMainnet
 * @notice Configure bridge peers between mainnet chains
 * @dev Run after deploying bridges to all mainnet chains
 *
 * Usage:
 *   Set environment variables with deployed bridge addresses:
 *     BRIDGE_ETHEREUM=0x...
 *     BRIDGE_BASE=0x...
 *     BRIDGE_ARBITRUM=0x... (optional)
 *     BRIDGE_OPTIMISM=0x... (optional)
 *
 *   Run on each chain:
 *     forge script script/deploy/ConfigurePeers.s.sol:ConfigurePeersMainnet \
 *       --rpc-url $RPC_ETHEREUM --broadcast
 */
contract ConfigurePeersMainnet is Script {
    struct PeerConfig {
        address bridge;
        uint32 eid;
        bool exists;
    }

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");

        // Get deployed bridge addresses from environment
        PeerConfig[4] memory peers;

        peers[0] = PeerConfig({
            bridge: vm.envAddress("BRIDGE_ETHEREUM"),
            eid: EID_ETHEREUM,
            exists: true
        });

        peers[1] = PeerConfig({
            bridge: vm.envAddress("BRIDGE_BASE"),
            eid: EID_BASE,
            exists: true
        });

        // Optional chains
        try vm.envAddress("BRIDGE_ARBITRUM") returns (address addr) {
            peers[2] = PeerConfig({bridge: addr, eid: EID_ARBITRUM, exists: true});
        } catch {}

        try vm.envAddress("BRIDGE_OPTIMISM") returns (address addr) {
            peers[3] = PeerConfig({bridge: addr, eid: EID_OPTIMISM, exists: true});
        } catch {}

        console.log("========================================");
        console.log("Configuring Mainnet Peers");
        console.log("========================================");

        for (uint256 i = 0; i < peers.length; i++) {
            if (peers[i].exists) {
                console.log("Bridge for EID", peers[i].eid, ":", peers[i].bridge);
            }
        }

        vm.startBroadcast(deployerPrivateKey);

        // Configure each bridge to know about all others
        for (uint256 i = 0; i < peers.length; i++) {
            if (!peers[i].exists) continue;

            // Try to call this bridge
            try ONFTBridge(peers[i].bridge).localEid() returns (uint32 eid) {
                if (eid == peers[i].eid) {
                    console.log("Configuring peers for EID:", peers[i].eid);
                    ONFTBridge bridge = ONFTBridge(peers[i].bridge);

                    // Set all other peers
                    for (uint256 j = 0; j < peers.length; j++) {
                        if (i == j || !peers[j].exists) continue;

                        bridge.setPeer(
                            peers[j].eid,
                            bytes32(uint256(uint160(peers[j].bridge)))
                        );
                        console.log("  Set peer", peers[j].eid, "->", peers[j].bridge);
                    }
                }
            } catch {}
        }

        vm.stopBroadcast();

        console.log("========================================");
        console.log("Mainnet peer configuration complete!");
        console.log("========================================");
    }
}

/**
 * @title ConfigureSinglePeer
 * @notice Configure a single peer connection between two chains
 * @dev Useful for adding new chains to existing deployment
 *
 * Usage:
 *   LOCAL_BRIDGE=0x... REMOTE_BRIDGE=0x... REMOTE_EID=30184 \
 *   forge script script/deploy/ConfigurePeers.s.sol:ConfigureSinglePeer \
 *     --rpc-url $RPC_ETHEREUM --broadcast
 */
contract ConfigureSinglePeer is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address localBridge = vm.envAddress("LOCAL_BRIDGE");
        address remoteBridge = vm.envAddress("REMOTE_BRIDGE");
        uint32 remoteEid = uint32(vm.envUint("REMOTE_EID"));

        console.log("========================================");
        console.log("Configuring Single Peer");
        console.log("Local Bridge:", localBridge);
        console.log("Remote Bridge:", remoteBridge);
        console.log("Remote EID:", remoteEid);
        console.log("========================================");

        vm.startBroadcast(deployerPrivateKey);

        ONFTBridge(localBridge).setPeer(
            remoteEid,
            bytes32(uint256(uint160(remoteBridge)))
        );

        vm.stopBroadcast();

        console.log("Peer configured successfully!");
    }
}
