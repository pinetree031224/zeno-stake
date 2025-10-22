// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/// @title ZenoStake - Minimal ERC20 staking (no rewards, no lock)
/// @notice Designed to test MetaMask Smart Account / UserOps with ERC20 approve → stake → withdraw.
/// @dev Users must approve this contract to spend their ERC20 before calling `stake`.
interface IERC20 {
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function transfer(address to, uint256 amount) external returns (bool);
    function balanceOf(address who) external view returns (uint256);
}

contract ZenoStake {
    IERC20 public immutable stakingToken;

    /// @dev amount staked per user
    mapping(address => uint256) public balances;

    /// @dev total tokens currently staked
    uint256 public totalStaked;

    event Staked(address indexed user, uint256 amount);
    event Withdrawn(address indexed user, uint256 amount);

    constructor(address _token) {
        require(_token != address(0), "Zero token");
        stakingToken = IERC20(_token);
    }

    /// @notice Stake `amount` of the ERC20 token. Caller must approve first.
    function stake(uint256 amount) external {
        require(amount > 0, "Amount = 0");

        // Pull tokens from user to this contract
        bool ok = stakingToken.transferFrom(msg.sender, address(this), amount);
        require(ok, "transferFrom failed");

        balances[msg.sender] += amount;
        totalStaked += amount;

        emit Staked(msg.sender, amount);
    }

    /// @notice Withdraw previously staked tokens (partial or full).
    function withdraw(uint256 amount) external {
        require(amount > 0, "Amount = 0");
        uint256 bal = balances[msg.sender];
        require(bal >= amount, "Insufficient staked");

        balances[msg.sender] = bal - amount;
        totalStaked -= amount;

        bool ok = stakingToken.transfer(msg.sender, amount);
        require(ok, "transfer failed");

        emit Withdrawn(msg.sender, amount);
    }

    /// @notice Convenience view into user's staked balance.
    function stakedOf(address user) external view returns (uint256) {
        return balances[user];
    }
}
