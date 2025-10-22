import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import hre from "hardhat";

async function main() {
  console.log("🚀 Deploying ZenoToken contract...");

  // Get the contract factory
  const ZenoToken = await ethers.getContractFactory("ZenoToken");

  // Deploy the contract
  const zenoToken = await ZenoToken.deploy();

  // Wait for deployment to be mined
  await zenoToken.waitForDeployment();

  const tokenAddress = await zenoToken.getAddress();
  console.log("✅ ZenoToken deployed to:", tokenAddress);

  // Get network info
  const network = await ethers.provider.getNetwork();
  const chainId = Number(network.chainId);
  
  console.log(`📍 Network: ${network.name} (Chain ID: ${chainId})`);

  // Save to deployments directory
  const outDir = path.join(__dirname, "../deployments");
  fs.mkdirSync(outDir, { recursive: true });
  
  // Read existing deployments
  const tokenPath = path.join(outDir, "zenoToken.json");
  let existingData: any = {};
  
  if (fs.existsSync(tokenPath)) {
    try {
      existingData = JSON.parse(fs.readFileSync(tokenPath, "utf-8"));
    } catch (err) {
      console.log("⚠️ Could not read existing zenoToken.json, creating new file");
    }
  }
  
  // Update with new deployment for this chain
  existingData[chainId.toString()] = {
    chainId: chainId,
    chainName: network.name,
    address: tokenAddress,
    deployedAt: new Date().toISOString(),
    contractName: "ZenoToken",
    tokenName: "ZenoToken",
    tokenSymbol: "ZENO",
    faucetAmount: "1000000000000000000000", // 1000 * 1e18
    initialSupply: "1000000000000000000000000" // 1_000_000 * 1e18
  };
  
  // Save ABI separately (shared across all networks)
  existingData.abi = (await hre.artifacts.readArtifact("ZenoToken")).abi;
  
  fs.writeFileSync(
    tokenPath,
    JSON.stringify(existingData, null, 2)
  );

  console.log(`📝 Deployment info saved to deployments/zenoToken.json (Chain ID: ${chainId})`);
  console.log("🔗 Copy this address to your frontend config:", tokenAddress);
  
  // Display token info
  console.log("\n📋 Token Information:");
  console.log("Name: ZenoToken (ZENO)");
  console.log("Faucet Amount: 1000 ZENO per claim");
  console.log("Initial Supply: 1,000,000 ZENO (minted to deployer)");
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});
