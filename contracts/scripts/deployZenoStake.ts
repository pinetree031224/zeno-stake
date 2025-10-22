import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import hre from "hardhat";

async function main() {
  console.log("🚀 Deploying ZenoStake contract...");

  // Get network info
  const network = await ethers.provider.getNetwork();
  const chainId = Number(network.chainId);
  
  console.log(`📍 Network: ${network.name} (Chain ID: ${chainId})`);

  // Try to get ZenoToken address from deployments
  let tokenAddress: string;
  const zenoTokenPath = path.join(__dirname, "../deployments/zenoToken.json");
  
  if (fs.existsSync(zenoTokenPath)) {
    try {
      const zenoTokenData = JSON.parse(fs.readFileSync(zenoTokenPath, "utf-8"));
      tokenAddress = zenoTokenData[chainId.toString()]?.address;
      
      if (tokenAddress) {
        console.log(`🔗 Using ZenoToken address: ${tokenAddress}`);
      } else {
        console.log("⚠️ ZenoToken not found for this network, please deploy ZenoToken first");
        console.log("Or provide token address as environment variable: TOKEN_ADDRESS=0x...");
        process.exit(1);
      }
    } catch (err) {
      console.log("⚠️ Could not read zenoToken.json");
      process.exit(1);
    }
  } else {
    console.log("⚠️ zenoToken.json not found, please deploy ZenoToken first");
    console.log("Or provide token address as environment variable: TOKEN_ADDRESS=0x...");
    process.exit(1);
  }

  // Allow override with environment variable
  if (process.env.TOKEN_ADDRESS) {
    tokenAddress = process.env.TOKEN_ADDRESS;
    console.log(`🔗 Using token address from env: ${tokenAddress}`);
  }

  // Get the contract factory
  const ZenoStake = await ethers.getContractFactory("ZenoStake");

  // Deploy the contract with token address
  const zenoStake = await ZenoStake.deploy(tokenAddress);

  // Wait for deployment to be mined
  await zenoStake.waitForDeployment();

  const stakeAddress = await zenoStake.getAddress();
  console.log("✅ ZenoStake deployed to:", stakeAddress);

  // Save to deployments directory
  const outDir = path.join(__dirname, "../deployments");
  fs.mkdirSync(outDir, { recursive: true });
  
  // Read existing deployments
  const stakePath = path.join(outDir, "zenoStake.json");
  let existingData: any = {};
  
  if (fs.existsSync(stakePath)) {
    try {
      existingData = JSON.parse(fs.readFileSync(stakePath, "utf-8"));
    } catch (err) {
      console.log("⚠️ Could not read existing zenoStake.json, creating new file");
    }
  }
  
  // Update with new deployment for this chain
  existingData[chainId.toString()] = {
    chainId: chainId,
    chainName: network.name,
    address: stakeAddress,
    deployedAt: new Date().toISOString(),
    contractName: "ZenoStake",
    stakingToken: tokenAddress,
    stakingTokenName: "ZenoToken",
    stakingTokenSymbol: "ZENO"
  };
  
  // Save ABI separately (shared across all networks)
  existingData.abi = (await hre.artifacts.readArtifact("ZenoStake")).abi;
  
  fs.writeFileSync(
    stakePath,
    JSON.stringify(existingData, null, 2)
  );

  console.log(`📝 Deployment info saved to deployments/zenoStake.json (Chain ID: ${chainId})`);
  console.log("🔗 Copy this address to your frontend config:", stakeAddress);
  
  // Display contract info
  console.log("\n📋 Contract Information:");
  console.log("Contract: ZenoStake");
  console.log("Staking Token:", tokenAddress);
  console.log("Token Name: ZenoToken (ZENO)");
  console.log("Features: Stake/Withdraw ZENO tokens (no rewards, no lock)");
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});
