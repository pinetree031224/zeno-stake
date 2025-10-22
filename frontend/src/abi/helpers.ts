
/*
  This file is auto-generated.
  Command: 'npm run genabi'
*/
import { ZenoTokenAddresses } from './ZenoTokenAddresses';
import { ZenoStakeAddresses } from './ZenoStakeAddresses';
import { ZenoHubAddresses } from './ZenoHubAddresses';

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
  return ZenoHubAddresses[chainId.toString() as keyof typeof ZenoHubAddresses];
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
