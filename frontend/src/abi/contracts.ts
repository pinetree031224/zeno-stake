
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
