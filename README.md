# ZenoStake - Smart Account Token Staking Platform

## 📋 Table of Contents
- [ZenoStake Overview](#zenostake-overview)
- [HyperSync Integration](#hypersync-integration)
- [Getting Started](#getting-started)
- [Smart Contracts](#smart-contracts)
- [Supported Networks](#supported-networks)

---

## 🚀 ZenoStake Overview

ZenoStake is a cutting-edge DeFi platform that enables seamless token staking using Smart Accounts (ERC-4337). Built with Next.js, wagmi, and RainbowKit, it provides a user-friendly interface for executing gas-efficient staking transactions.

### ✨ Key Features
- **Smart Account Integration**: Execute transactions through ERC-4337 Smart Accounts
- **Multi-Chain Support**: Deployed on Sepolia Testnet and Monad Testnet
- **Token Staking**: Stake and unstake ZENO tokens with no lock period
- **Real-time Tracking**: Monitor all staking activities via HyperSync indexer
- **User-friendly UI**: Clean, modern interface with consistent design
- **Faucet Integration**: Claim ZENO tokens for testing

### 🛠️ Tech Stack
- **Frontend**: Next.js 14, React, TypeScript
- **Styling**: Tailwind CSS with custom theme
- **Blockchain**: wagmi, RainbowKit, viem
- **Smart Accounts**: MetaMask Smart Account, Alchemy AA SDK
- **Indexing**: HyperSync Protocol (Envio)

### 📱 Pages
- **Smart Account**: Initialize, deploy, and fund Smart Accounts
- **Stake**: Stake ZENO tokens with percentage slider
- **Unstake**: Unstake ZENO tokens with percentage slider
- **HyperSync Dashboard**: Real-time tracking of all staking activities

---

## 📊 HyperSync Integration

ZenoStake integrates with HyperSync Protocol to provide real-time indexing and querying of staking events. All staking transactions are automatically indexed and can be queried through GraphQL.

### 🔗 Endpoint
```
https://indexer.dev.hyperindex.xyz/fa7bbb8/v1/graphql
```

### 📝 Available Events
- `ZenoHub_FaucetClaimed`: When users claim ZENO tokens from faucet
- `ZenoHub_TokenStaked`: When users stake ZENO tokens
- `ZenoHub_TokenUnstaked`: When users unstake ZENO tokens

### 💻 GraphQL Query Example

```graphql
query GetZenoHubEvents {
  ZenoHub_FaucetClaimed(order_by: { timestamp: desc }) {
    user
    token
    amount
    timestamp
  }
  ZenoHub_TokenStaked(order_by: { timestamp: desc }) {
    user
    token
    amount
    timestamp
  }
  ZenoHub_TokenUnstaked(order_by: { timestamp: desc }) {
    user
    token
    amount
    timestamp
  }
}
```

### 📈 Sample Response

```json

```

### 🔍 Field Descriptions
- **user**: Smart Account address that performed the action
- **token**: ZENO token contract address
- **amount**: Amount in token units (18 decimals)
- **timestamp**: Unix timestamp of the transaction

### 📊 Real-time Dashboard
The HyperSync Dashboard in ZenoStake automatically queries this endpoint to display the latest staking activities in a user-friendly format.

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- MetaMask wallet
- Testnet ETH/MON for gas fees

### Installation

1. **Clone Repository**
   ```bash
   git clone <repository-url>
   cd zeno-stake
   ```

2. **Install Dependencies**
   ```bash
   # Install contract dependencies
   cd contracts
   npm install
   
   # Install frontend dependencies
   cd ../frontend
   npm install
   ```

3. **Deploy Contracts**
   ```bash
   # Deploy ZenoToken
   cd contracts
   npx hardhat run scripts/deployZenoToken.ts --network monad
   
   # Deploy ZenoStake
   npx hardhat run scripts/deployZenoStake.ts --network monad
   
   # Deploy ZenoHub
   npx hardhat run scripts/deployZenoHub.ts --network monad
   ```

4. **Generate ABI Files**
   ```bash
   cd frontend
   npm run genabi
   ```

5. **Configure Environment**
   ```bash
   # Add your bundler URLs
   NEXT_PUBLIC_SEPOLIA_BUNDLER_URL=your_sepolia_bundler_url
   NEXT_PUBLIC_MONAD_BUNDLER_URL=your_monad_bundler_url
   ```

6. **Run Development Server**
   ```bash
   npm run dev
   ```

7. **Access the Application**
   - Open [http://localhost:3000](http://localhost:3000)
   - Connect your MetaMask wallet
   - Select Sepolia or Monad testnet
   - Start staking!

---

## 📚 Smart Contracts

### Core Contracts
- **ZenoToken**: ERC-20 token with faucet functionality (1000 ZENO per claim)
- **ZenoStake**: Core staking contract for ZENO tokens (no lock period, no rewards)
- **ZenoHub**: Event recording contract for HyperSync indexing

### Contract Features
- **Faucet**: Claim 1000 ZENO tokens per transaction
- **Staking**: Stake any amount of ZENO tokens
- **Unstaking**: Unstake any amount of staked tokens
- **No Lock Period**: Tokens can be unstaked immediately
- **No Rewards**: Simple staking without reward mechanism

### Deployment Scripts
- `deployZenoToken.ts`: Deploy ZenoToken contract
- `deployZenoStake.ts`: Deploy ZenoStake contract (requires ZenoToken)
- `deployZenoHub.ts`: Deploy ZenoHub contract (event recorder)

---

## 🌐 Supported Networks

- **Sepolia Testnet** (Chain ID: 11155111)
- **Monad Testnet** (Chain ID: 10143)

### Network Configuration
Both networks support:
- Smart Account transactions
- ZENO token staking
- HyperSync event indexing
- Faucet functionality

---

## 🎨 UI Features

### Design System
- **Theme**: Dark theme with custom color palette
- **Typography**: Montserrat font family
- **Layout**: Responsive sidebar navigation
- **Components**: Consistent card-based design

### Color Palette
- Primary Background: `#070415`
- Card Background: `#09202D`
- Balance Background: `#082C37`
- Button Primary: `#0B4049`
- Border Color: `#081C2A`

### Navigation
- **Smart Account**: Manage Smart Account setup and funding
- **Stake**: Stake ZENO tokens with percentage slider
- **Unstake**: Unstake ZENO tokens with percentage slider
- **HyperSync**: View real-time staking events

---

## 📞 Support

For questions or issues, please refer to the documentation or contact the development team.

### Common Issues
- **Smart Account not deploying**: Ensure you have enough ETH/MON for gas
- **Faucet not working**: Check network connection and try again
- **Staking failing**: Verify token balance and Smart Account funding