// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {
    MessagingParams,
    MessagingFee,
    MessagingReceipt,
    Origin,
    ILayerZeroEndpointV2
} from "@layerzerolabs/lz-evm-protocol-v2/contracts/interfaces/ILayerZeroEndpointV2.sol";

/**
 * @title MockLZEndpoint
 * @notice Mock LayerZero endpoint for testing cross-chain functionality
 * @dev Minimal implementation for unit testing - does NOT simulate actual cross-chain messaging
 */
contract MockLZEndpoint {
    // =========================================================================
    // State Variables
    // =========================================================================

    uint32 public eid;
    uint64 public nonce;

    // Pending messages to be delivered
    struct Message {
        uint32 dstEid;
        address sender;
        bytes32 receiver;
        bytes message;
        bytes options;
        bool delivered;
    }

    Message[] public pendingMessages;

    // Mapping: receiver OApp => configured peer for eid
    mapping(address => mapping(uint32 => bytes32)) public peers;

    // Mock delegate
    mapping(address => address) public delegates;

    // =========================================================================
    // Constructor
    // =========================================================================

    constructor(uint32 _eid) {
        eid = _eid;
    }

    // =========================================================================
    // ILayerZeroEndpointV2 Interface (Partial)
    // =========================================================================

    function quote(
        MessagingParams calldata /*_params*/,
        address /*_sender*/
    ) external pure returns (MessagingFee memory) {
        // Return a mock fee
        return MessagingFee({
            nativeFee: 0.001 ether,
            lzTokenFee: 0
        });
    }

    function send(
        MessagingParams calldata _params,
        address _refundAddress
    ) external payable returns (MessagingReceipt memory) {
        nonce++;

        // Store message for later delivery
        pendingMessages.push(Message({
            dstEid: _params.dstEid,
            sender: msg.sender,
            receiver: _params.receiver,
            message: _params.message,
            options: _params.options,
            delivered: false
        }));

        // Refund excess
        if (msg.value > 0.001 ether) {
            payable(_refundAddress).transfer(msg.value - 0.001 ether);
        }

        return MessagingReceipt({
            guid: keccak256(abi.encodePacked(eid, msg.sender, _params.dstEid, nonce)),
            nonce: nonce,
            fee: MessagingFee({nativeFee: 0.001 ether, lzTokenFee: 0})
        });
    }

    function setDelegate(address _delegate) external {
        delegates[msg.sender] = _delegate;
    }

    // =========================================================================
    // Testing Helpers
    // =========================================================================

    /**
     * @notice Set peer for an OApp (called by OApp during setPeer)
     */
    function setPeer(address _oapp, uint32 _eid, bytes32 _peer) external {
        peers[_oapp][_eid] = _peer;
    }

    /**
     * @notice Deliver a pending message to destination
     * @param _msgIndex Index of the message in pendingMessages
     * @param _dstEndpoint The destination endpoint (this contract on another "chain")
     * @param _dstOApp The destination OApp address
     */
    function deliverMessage(
        uint256 _msgIndex,
        MockLZEndpoint _dstEndpoint,
        address _dstOApp
    ) external {
        require(_msgIndex < pendingMessages.length, "Invalid message index");
        Message storage msg_ = pendingMessages[_msgIndex];
        require(!msg_.delivered, "Already delivered");

        msg_.delivered = true;

        // Build origin
        Origin memory origin = Origin({
            srcEid: eid,
            sender: bytes32(uint256(uint160(msg_.sender))),
            nonce: nonce
        });

        bytes32 guid = keccak256(abi.encodePacked(eid, msg_.sender, msg_.dstEid, nonce));

        // Call lzReceive on destination
        _dstEndpoint.lzReceive(_dstOApp, origin, guid, msg_.message);
    }

    /**
     * @notice Simulate receiving a message (called by deliverMessage on "remote" endpoint)
     */
    function lzReceive(
        address _oapp,
        Origin memory _origin,
        bytes32 _guid,
        bytes memory _message
    ) external {
        // Call the OApp's lzReceive
        IOAppReceiver(_oapp).lzReceive(_origin, _guid, _message, address(this), "");
    }

    /**
     * @notice Get number of pending messages
     */
    function pendingMessageCount() external view returns (uint256) {
        return pendingMessages.length;
    }

    /**
     * @notice Get the EID for this endpoint
     */
    function localEid() external view returns (uint32) {
        return eid;
    }
}

interface IOAppReceiver {
    function lzReceive(
        Origin calldata _origin,
        bytes32 _guid,
        bytes calldata _message,
        address _executor,
        bytes calldata _extraData
    ) external payable;
}
