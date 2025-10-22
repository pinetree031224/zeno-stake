// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title ZenoHub - Event relay contract for tracking Faucet, Stake and Unstake actions
/// @notice Used only for Envio indexing, mirrors external dApp events
contract ZenoHub {
    address public owner;

    // ===================== EVENTS =====================
    /// @notice Emitted when a user claims faucet tokens
    event FaucetClaimed(
        address indexed user,
        address indexed token,
        uint256 amount,
        uint256 timestamp
    );

    /// @notice Emitted when a user stakes tokens
    event TokenStaked(
        address indexed user,
        address indexed token,
        uint256 amount,
        uint256 timestamp
    );

    /// @notice Emitted when a user unstakes tokens
    event TokenUnstaked(
        address indexed user,
        address indexed token,
        uint256 amount,
        uint256 timestamp
    );

    // ===================== MODIFIERS =====================
    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "Invalid address");
        owner = newOwner;
    }

    // ===================== RECORD FUNCTIONS =====================
    /// @notice Record faucet claim
    function recordFaucetClaim(address token, uint256 amount) external {
        emit FaucetClaimed(msg.sender, token, amount, block.timestamp);
    }

    /// @notice Record stake action
    function recordStake(address token, uint256 amount) external {
        emit TokenStaked(msg.sender, token, amount, block.timestamp);
    }

    /// @notice Record unstake action
    function recordUnstake(address token, uint256 amount) external {
        emit TokenUnstaked(msg.sender, token, amount, block.timestamp);
    }
}
