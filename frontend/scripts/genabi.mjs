import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Danh sách contracts cần generate
const CONTRACTS = ["ZenoToken", "ZenoStake", "ZenoHub"];

// Path: từ frontend/scripts lên zeno-stake, vào contracts
const contractsDir = path.resolve(__dirname, "../../contracts");
const deploymentsDir = path.join(contractsDir, "deployments");

// Output: frontend/src/abi
const outdir = path.resolve(__dirname, "../src/abi");

if (!fs.existsSync(outdir)) {
  fs.mkdirSync(outdir, { recursive: true });
}

const line = "\n===================================================================\n";

if (!fs.existsSync(contractsDir)) {
  console.error(`${line}Unable to locate contracts directory at ${contractsDir}${line}`);
  process.exit(1);
}

// ===================== ZenoToken =====================
console.log("\n🔄 Generating ZenoToken...");

const zenoTokenFile = path.join(deploymentsDir, "zenoToken.json");
if (!fs.existsSync(zenoTokenFile)) {
  console.error(`${line}ZenoToken deployment not found at ${zenoTokenFile}${line}`);
  process.exit(1);
}

const zenoTokenDeployment = JSON.parse(fs.readFileSync(zenoTokenFile, "utf-8"));

const zenoTokenABI = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ZenoTokenABI = ${JSON.stringify({ abi: zenoTokenDeployment.abi }, null, 2)} as const;
`;

// Generate ZenoToken addresses for all chains
const zenoTokenChains = Object.keys(zenoTokenDeployment).filter(key => key !== 'abi');
console.log(`📦 Found ${zenoTokenChains.length} ZenoToken chain(s): ${zenoTokenChains.join(', ')}`);

const zenoTokenAddressEntries = zenoTokenChains.map(chainId => {
  const chainData = zenoTokenDeployment[chainId];
  return `  "${chainId}": { address: "${chainData.address}", chainId: ${chainData.chainId}, chainName: "${chainData.chainName}" }`;
}).join(',\n');

const zenoTokenAddress = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ZenoTokenAddresses = { 
${zenoTokenAddressEntries}
};
`;

fs.writeFileSync(path.join(outdir, "ZenoTokenABI.ts"), zenoTokenABI, "utf-8");
fs.writeFileSync(path.join(outdir, "ZenoTokenAddresses.ts"), zenoTokenAddress, "utf-8");

console.log(`✅ Generated ZenoTokenABI.ts`);
console.log(`✅ Generated ZenoTokenAddresses.ts`);

// ===================== ZenoStake =====================
console.log("\n🔄 Generating ZenoStake...");

const zenoStakeFile = path.join(deploymentsDir, "zenoStake.json");
if (!fs.existsSync(zenoStakeFile)) {
  console.error(`${line}ZenoStake deployment not found at ${zenoStakeFile}${line}`);
  process.exit(1);
}

const zenoStakeDeployment = JSON.parse(fs.readFileSync(zenoStakeFile, "utf-8"));

const zenoStakeABI = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ZenoStakeABI = ${JSON.stringify({ abi: zenoStakeDeployment.abi }, null, 2)} as const;
`;

// Generate ZenoStake addresses for all chains
const zenoStakeChains = Object.keys(zenoStakeDeployment).filter(key => key !== 'abi');
console.log(`📦 Found ${zenoStakeChains.length} ZenoStake chain(s): ${zenoStakeChains.join(', ')}`);

const zenoStakeAddressEntries = zenoStakeChains.map(chainId => {
  const chainData = zenoStakeDeployment[chainId];
  return `  "${chainId}": { address: "${chainData.address}", chainId: ${chainData.chainId}, chainName: "${chainData.chainName}" }`;
}).join(',\n');

const zenoStakeAddress = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ZenoStakeAddresses = { 
${zenoStakeAddressEntries}
};
`;

fs.writeFileSync(path.join(outdir, "ZenoStakeABI.ts"), zenoStakeABI, "utf-8");
fs.writeFileSync(path.join(outdir, "ZenoStakeAddresses.ts"), zenoStakeAddress, "utf-8");

console.log(`✅ Generated ZenoStakeABI.ts`);
console.log(`✅ Generated ZenoStakeAddresses.ts`);

// ===================== Helper Functions =====================
// Generate helper functions for all contracts
const helperFunctions = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
import { ZenoTokenAddresses } from './ZenoTokenAddresses';
import { ZenoStakeAddresses } from './ZenoStakeAddresses';

// Helper to get ZenoToken address by chainId
export function getZenoTokenAddress(chainId: number): string | undefined {
  const chain = ZenoTokenAddresses[chainId.toString() as keyof typeof ZenoTokenAddresses];
  return chain?.address;
}

// Helper to get ZenoStake address by chainId  
export function getZenoStakeAddress(chainId: number): string | undefined {
  const chain = ZenoStakeAddresses[chainId.toString() as keyof typeof ZenoStakeAddresses];
  return chain?.address;
}

// Helper to get ZenoHub address by chainId  
export function getZenoHubAddress(chainId: number): string | undefined {
  const chain = ZenoHubAddresses[chainId.toString() as keyof typeof ZenoHubAddresses];
  return chain?.address;
}

// Get all available chain IDs
export function getAvailableChains() {
  const zenoTokenChains = Object.keys(ZenoTokenAddresses);
  const zenoStakeChains = Object.keys(ZenoStakeAddresses);
  const zenoHubChains = Object.keys(ZenoHubAddresses);
  
  // Return intersection of all three
  return zenoTokenChains.filter(chainId => 
    zenoStakeChains.includes(chainId) && zenoHubChains.includes(chainId)
  );
}
`;

fs.writeFileSync(path.join(outdir, "helpers.ts"), helperFunctions, "utf-8");
console.log(`✅ Generated helpers.ts`);

// ===================== ZenoHub =====================
console.log("\n🔄 Generating ZenoHub...");

const zenoHubFile = path.join(deploymentsDir, "zenoHub.json");
if (!fs.existsSync(zenoHubFile)) {
  console.error(`${line}ZenoHub deployment not found at ${zenoHubFile}${line}`);
  process.exit(1);
}

const zenoHubDeployment = JSON.parse(fs.readFileSync(zenoHubFile, "utf-8"));

const zenoHubABI = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ZenoHubABI = ${JSON.stringify({ abi: zenoHubDeployment.abi }, null, 2)} as const;
`;

// Generate ZenoHub addresses for all chains
const zenoHubChains = Object.keys(zenoHubDeployment).filter(key => key !== 'abi');
const zenoHubAddresses = {};
zenoHubChains.forEach(chainId => {
  zenoHubAddresses[chainId] = zenoHubDeployment[chainId].address;
});

const zenoHubAddressesTs = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
export const ZenoHubAddresses = ${JSON.stringify(zenoHubAddresses, null, 2)} as const;
`;

fs.writeFileSync(path.join(outdir, "ZenoHubABI.ts"), zenoHubABI, "utf-8");
fs.writeFileSync(path.join(outdir, "ZenoHubAddresses.ts"), zenoHubAddressesTs, "utf-8");
console.log(`✅ Generated ZenoHubABI.ts`);
console.log(`✅ Generated ZenoHubAddresses.ts`);

// ===================== contracts.ts (tổng hợp) =====================
const contractsTs = `
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
import { ZenoTokenABI } from './ZenoTokenABI';
import { ZenoTokenAddresses } from './ZenoTokenAddresses';
import { ZenoStakeABI } from './ZenoStakeABI';
import { ZenoStakeAddresses } from './ZenoStakeAddresses';
import { ZenoHubABI } from './ZenoHubABI';
import { ZenoHubAddresses } from './ZenoHubAddresses';
import { getZenoTokenAddress, getZenoStakeAddress, getZenoHubAddress, getAvailableChains } from './helpers';

// Export tất cả ABIs
export const ABIs = {
  ZenoToken: ZenoTokenABI.abi,
  ZenoStake: ZenoStakeABI.abi,
  ZenoHub: ZenoHubABI.abi,
};

// Export tất cả Addresses
export const Addresses = {
  ZenoToken: ZenoTokenAddresses,
  ZenoStake: ZenoStakeAddresses,
  ZenoHub: ZenoHubAddresses,
};

// Export individual contracts
export { ZenoTokenABI, ZenoTokenAddresses };
export { ZenoStakeABI, ZenoStakeAddresses };
export { ZenoHubABI, ZenoHubAddresses };
export { getZenoTokenAddress, getZenoStakeAddress, getZenoHubAddress, getAvailableChains };
`;

fs.writeFileSync(path.join(outdir, "contracts.ts"), contractsTs, "utf-8");

console.log(`\n🎉 All done! Generated files:`);
console.log(`   - ZenoTokenABI.ts`);
console.log(`   - ZenoTokenAddresses.ts`);
console.log(`   - ZenoStakeABI.ts`);
console.log(`   - ZenoStakeAddresses.ts`);
console.log(`   - ZenoHubABI.ts`);
console.log(`   - ZenoHubAddresses.ts`);
console.log(`   - helpers.ts`);
console.log(`   - contracts.ts (tổng hợp)`);

console.log(`\n📝 Usage example:`);
console.log(`   import { ABIs, Addresses, getZenoTokenAddress, getZenoStakeAddress, getZenoHubAddress } from '@/abi/contracts';`);
console.log(`   const zenoTokenABI = ABIs.ZenoToken;`);
console.log(`   const zenoTokenAddress = getZenoTokenAddress(10143);`);
console.log(`   const zenoStakeAddress = getZenoStakeAddress(10143);`);
console.log(`   const zenoHubAddress = getZenoHubAddress(10143);`);