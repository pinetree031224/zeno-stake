import { ethers } from "hardhat";
import * as fs from "fs";
import * as path from "path";
import hre from "hardhat";

async function main() {
  console.log("🚀 Deploying ZenoHub contract...");

  // Get network info
  const network = await ethers.provider.getNetwork();
  const chainId = Number(network.chainId);
  
  console.log(`📍 Network: ${network.name} (Chain ID: ${chainId})`);

  // Get the contract factory
  const ZenoHub = await ethers.getContractFactory("ZenoHub");

  // Deploy the contract (no constructor parameters needed)
  const zenoHub = await ZenoHub.deploy();

  // Wait for deployment to be mined
  await zenoHub.waitForDeployment();

  const hubAddress = await zenoHub.getAddress();
  console.log("✅ ZenoHub deployed to:", hubAddress);

  // Save to deployments directory
  const outDir = path.join(__dirname, "../deployments");
  fs.mkdirSync(outDir, { recursive: true });
  
  // Read existing deployments
  const hubPath = path.join(outDir, "zenoHub.json");
  let existingData: any = {};
  
  if (fs.existsSync(hubPath)) {
    try {
      existingData = JSON.parse(fs.readFileSync(hubPath, "utf-8"));
    } catch (err) {
      console.log("⚠️ Could not read existing zenoHub.json, creating new file");
    }
  }
  
  // Update with new deployment for this chain
  existingData[chainId.toString()] = {
    chainId: chainId,
    chainName: network.name,
    address: hubAddress,
    deployedAt: new Date().toISOString(),
    contractName: "ZenoHub"
  };
  
  // Save ABI separately (shared across all networks)
  existingData.abi = (await hre.artifacts.readArtifact("ZenoHub")).abi;
  
  fs.writeFileSync(
    hubPath,
    JSON.stringify(existingData, null, 2)
  );

  console.log(`📝 Deployment info saved to deployments/zenoHub.json (Chain ID: ${chainId})`);
  console.log("🔗 Copy this address to your frontend config:", hubAddress);
  
  // Display contract info
  console.log("\n📋 Contract Information:");
  console.log("Contract: ZenoHub");
  console.log("Purpose: Event relay contract for Envio indexing");
  console.log("Features: Records Faucet, Stake, and Unstake events");
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
  process.exitCode = 1;
});
