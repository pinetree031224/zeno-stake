"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAccount } from "wagmi";
import { createMetaMaskSmartAccount, deploySmartAccount } from "@/config/smartAccount";
import { getChainName, getExplorerUrl } from "@/lib/utils";
import { createPublicClient, createWalletClient, http, custom, parseEther, formatEther } from "viem";
import { monadTestnet } from "@/config/wagmi";
import { sepolia } from "wagmi/chains";
import Image from "next/image";

export function SmartAccountInfo() {
  const { chainId, address, isConnected } = useAccount();
  
  // Only use supported chains (10143: Monad, 11155111: Sepolia)
  const supportedChainId = chainId === 10143 || chainId === 11155111 ? chainId : null;
  
  const [smartAccountAddress, setSmartAccountAddress] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [isDeploying, setIsDeploying] = useState(false);
  const [isDeployed, setIsDeployed] = useState(false);
  const [deployTxHash, setDeployTxHash] = useState("");
  const [showDeployAlert, setShowDeployAlert] = useState(false);
  const [currentChainId, setCurrentChainId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Deposit states
  const [depositAmount, setDepositAmount] = useState("");
  const [isDepositing, setIsDepositing] = useState(false);
  const [depositTxHash, setDepositTxHash] = useState("");
  const [showDepositAlert, setShowDepositAlert] = useState(false);
  const depositAlertRef = useRef<HTMLDivElement>(null);
  
  // EOA Balance state
  const [eoaBalance, setEoaBalance] = useState("0");

  // Available tokens based on network
  const availableTokens = [
    {
      id: "native",
      name: supportedChainId === 10143 ? "MON" : supportedChainId === 11155111 ? "ETH" : "Select Network",
      symbol: supportedChainId === 10143 ? "MON" : supportedChainId === 11155111 ? "ETH" : "N/A",
      icon: supportedChainId === 10143 ? "/monad.svg" : supportedChainId === 11155111 ? "/eth.svg" : "/eth.svg"
    }
  ];


  // Auto-hide deploy alert after 5 seconds
  useEffect(() => {
    if (showDeployAlert) {
      const timer = setTimeout(() => {
        setShowDeployAlert(false);
        setDeployTxHash("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showDeployAlert]);

  // Auto-hide deposit alert after 5 seconds
  useEffect(() => {
    if (showDepositAlert) {
      const timer = setTimeout(() => {
        setShowDepositAlert(false);
        setDepositTxHash("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showDepositAlert]);

  // Close deposit alert when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (depositTxHash && depositAlertRef.current) {
        const target = event.target as HTMLElement;
        if (!depositAlertRef.current.contains(target)) {
          setDepositTxHash("");
        }
      }
    };

    if (depositTxHash) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [depositTxHash]);

  // Load EOA balance based on selected token
  const loadEoaBalance = useCallback(async () => {
    if (!address || !supportedChainId) return;

    try {
      const provider = window.ethereum;
      if (!provider) return;

      const chain = supportedChainId === 11155111 ? sepolia : monadTestnet;
      const publicClient = createPublicClient({
        chain,
        transport: http(),
      });

      // Load native token balance (ETH/MON)
      const balance = await publicClient.getBalance({
        address: address as `0x${string}`,
      });
      setEoaBalance(formatEther(balance));
    } catch (error) {
      console.error("Error loading EOA balance:", error);
    }
  }, [address, supportedChainId]);

  // Load EOA balance when component mounts or address changes
  useEffect(() => {
    loadEoaBalance();
  }, [loadEoaBalance]);


  const handleInit = useCallback(async () => {
    if (!supportedChainId) {
      setError("Please connect wallet and select a network!");
      return;
    }

    setIsCreating(true);
    setError(null);

    try {
      const { smartAccount, publicClient } = await createMetaMaskSmartAccount(supportedChainId);
      const sa = await smartAccount.getAddress();
      
      const code = await publicClient.getCode({ address: sa });
      const deployed = code && code !== "0x";
      setIsDeployed(deployed || false);
      
      setSmartAccountAddress(sa);
      setCurrentChainId(supportedChainId);
      
    } catch (err: unknown) {
      const error = err as Error;
      const errorMsg = error.message || String(err);
      setError(errorMsg);
      console.error("Init error:", err);
    } finally {
      setIsCreating(false);
    }
  }, [supportedChainId]);


  const handleDeploy = async () => {
    if (!smartAccountAddress) {
      setError("Please initialize Smart Account first!");
      return;
    }

    if (!supportedChainId) {
      setError("Chain ID not found!");
      return;
    }

    setIsDeploying(true);
    setError(null);

    try {
      const result = await deploySmartAccount(supportedChainId);
      
      if (result.alreadyDeployed) {
        setIsDeployed(true);
      } else {
        setIsDeployed(true);
        setDeployTxHash(result.txHash || "");
        setShowDeployAlert(true);
      }
    } catch (err: unknown) {
      const error = err as Error;
      const errorMsg = error.message || String(err);
      setError(errorMsg);
      console.error("Deploy error:", err);
    } finally {
      setIsDeploying(false);
    }
  };

  const handleDeposit = async () => {
    if (!smartAccountAddress) {
      setError("Please initialize Smart Account first!");
      return;
    }

    if (!depositAmount || parseFloat(depositAmount) <= 0) {
      setError("Please enter a valid amount");
      return;
    }

    if (!supportedChainId) {
      setError("Chain ID not found!");
      return;
    }

    setIsDepositing(true);
    setError(null);
    setDepositTxHash("");

    try {
      const provider = window.ethereum;
      if (!provider) throw new Error("Wallet not found");

      const chain = supportedChainId === 11155111 ? sepolia : monadTestnet;
      const walletAddress = address as `0x${string}`;

      const walletClient = createWalletClient({
        account: walletAddress,
        chain,
        transport: custom(provider),
      });

      const publicClient = createPublicClient({
        chain,
        transport: http(),
      });

      // Deposit native token (MON/ETH)
      const hash = await walletClient.sendTransaction({
        to: smartAccountAddress as `0x${string}`,
        value: parseEther(depositAmount),
      });

      setDepositTxHash(hash);
      setShowDepositAlert(true);

      // Wait for transaction
      await publicClient.waitForTransactionReceipt({
        hash: hash as `0x${string}`,
        timeout: 60_000,
      });

      setDepositAmount("");
      
    } catch (err: unknown) {
      const error = err as Error;
      const errorMsg = error.message || String(err);
      setError(`Deposit failed: ${errorMsg}`);
      console.error("Deposit error:", err);
    } finally {
      setIsDepositing(false);
    }
  };


  // Auto-initialize Smart Account when component mounts or chainId changes
  useEffect(() => {
    if (isConnected && supportedChainId) {
      // Reset state when chainId changes
      setSmartAccountAddress("");
      setIsDeployed(false);
      setDeployTxHash("");
      setDepositTxHash("");
      setError(null);
      
      // Re-initialize with new chainId
      handleInit();
    }
  }, [isConnected, supportedChainId, handleInit]);

  if (!isConnected) {
    return null;
  }

  return (
    <div className="p-6 rounded-lg shadow-lg" style={{ backgroundColor: 'var(--card-background)', border: '2px solid var(--border-color)' }}>
      <h3 className="heading-2 mb-4" style={{ color: 'var(--text-primary)' }}>
        Your Smart Account
      </h3>
      
      
      {!smartAccountAddress ? (
        <div>
          <p className="bodyTextSize mb-4" style={{ color: 'var(--text-primary)' }}>
            <strong>Step 1:</strong> Initialize Smart Account (counterfactual address)
          </p>
          {!supportedChainId && (
            <div className="mb-3 p-3 bg-yellow-900/20 border border-yellow-500 rounded">
              <p className="bodyTextSize" style={{ color: '#fbbf24' }}>⚠️ Please select a network first</p>
            </div>
          )}
          <button
            onClick={handleInit}
            disabled={isCreating || !supportedChainId}
            className={`h-10 px-4 button-text flex items-center justify-center rounded-lg transition-colors ${
              isCreating || !supportedChainId
                ? 'bg-button-inactive text-gray-800 cursor-not-allowed'
                : 'bg-button-primary text-white hover:opacity-90'
            }`}
          >
            {isCreating ? "Creating..." : "Initialize Smart Account"}
          </button>
          {error && (
            <div className="mt-3 p-3 bg-red-900/20 border border-red-500 rounded">
              <p className="text-[16px] text-red-500 font-semibold">Error:</p>
              <p className="text-[16px] text-red-400 mt-1">{error}</p>
            </div>
          )}
        </div>
      ) : (
        <div>
          {/* EOA Wallet Row */}
          <div className="mb-3">
            <div className="flex items-center justify-between">
              <span className="bodyTextSize" style={{ color: 'var(--text-primary)' }}>EOA Wallet:</span>
              <div className="flex items-center gap-2">
                <span className="bodyTextSize font-mono" style={{ color: 'var(--text-primary)' }}>{address}</span>
              </div>
            </div>
          </div>
          
          {/* Address Row */}
          <div className="mb-3">
            <div className="flex items-center justify-between">
              <span className="bodyTextSize" style={{ color: 'var(--text-primary)' }}>Smart Account:</span>
              <div className="flex items-center gap-2">
                <span className="bodyTextSize font-mono" style={{ color: 'var(--text-primary)' }}>{smartAccountAddress}</span>
              </div>
            </div>
          </div>
          
          {/* Status Row */}
          <div className="mb-3">
            <div className="flex items-center justify-between">
              <span className="bodyTextSize" style={{ color: 'var(--text-primary)' }}>Status:</span>
              <div className="flex items-center gap-2">
                {isDeployed ? (
                  <div className="w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                    <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                  </div>
                ) : (
                  <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center">
                    <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
                <span className="bodyTextSize" style={{ color: 'var(--text-primary)' }}>
                  {isDeployed ? 'Deployed' : 'Not Deployed'}
                </span>
              </div>
            </div>
          </div>
          

          {!isDeployed && (
            <div className="space-y-3 mb-4">
              <div className="mb-3 p-3 bg-yellow-900/20 border border-yellow-500 rounded-lg">
                <p className="bodyTextSize text-center font-bold" style={{ color: '#fbbf24' }}>
                  ⚠️ Please Deploy Smart Account to Use ZenoStake!
                </p>
              </div>
              <button
                onClick={handleDeploy}
                disabled={isDeploying}
                className={`w-full h-10 px-4 text-[16px] font-semibold flex items-center justify-center rounded-lg transition-colors ${
                  isDeploying
                    ? 'bg-button-inactive text-gray-800 cursor-not-allowed'
                    : 'bg-button-primary text-white hover:opacity-90'
                }`}
              >
                {isDeploying ? "Deploying..." : "Deploy Smart Account"}
              </button>
            </div>
          )}

          {showDeployAlert && deployTxHash && (
            <div 
              className="fixed inset-0 z-50 flex items-end justify-end p-6"
              onClick={() => setDeployTxHash("")}
            >
              <div 
                className="w-60 p-4 bg-green-100 border border-green-400 rounded-lg text-center shadow-lg"
                onClick={(e) => e.stopPropagation()}
              >
                <p className="text-[16px] font-semibold text-green-800">Deploy successful!</p>
                <a
                  href={`${getExplorerUrl(currentChainId)}/tx/${deployTxHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-green-700 hover:text-green-800 hover:underline mt-2 inline-block"
                >
                  View Transaction →
                </a>
              </div>
            </div>
          )}

          {/* Deposit to Smart Account - Only show when deployed */}
          {isDeployed && (
            <div className="mt-6 pt-6" style={{ borderTop: '2px solid var(--border-color)' }}>
            
            {/* Row: Token with input and Deposit */}
            <div className="grid grid-cols-2 gap-3 mb-3">
               {/* Token Selector with Input */}
               <div className="relative token-dropdown">
                 <div className="flex justify-between items-center mb-2">
                   <label className="text-sm text-gray-400">Token</label>
                   <div className="flex items-center gap-2">
                     <span className="text-xs text-gray-500 font-bold">
                       {parseFloat(eoaBalance).toFixed(2)}
                     </span>
                   </div>
                 </div>
                 <div className="w-full h-[42px] px-4 bg-button-inactive rounded-lg text-gray-800 text-[16px] font-semibold flex items-center gap-2 shadow-md"
                      style={{ border: '1px solid var(--border-color)' }}>
                   <Image
                     src={availableTokens[0].icon}
                     alt={availableTokens[0].symbol}
                     width={20}
                     height={20}
                     className="w-5 h-5"
                   />
                   <span>{availableTokens[0].symbol}</span>
                   <div className="flex-1 flex justify-end">
                     <input
                       type="number"
                       value={depositAmount}
                       onChange={(e) => setDepositAmount(e.target.value)}
                       placeholder="0.0"
                       className="w-full bg-transparent text-right text-gray-800 placeholder-gray-400 text-[16px] font-semibold focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                     />
                   </div>
                 </div>
               </div>

              {/* Deposit Button */}
              <div className="flex items-end">
                <button
                  onClick={handleDeposit}
                  disabled={isDepositing || !depositAmount}
                  className={`w-full h-[42px] px-4 text-[16px] font-semibold flex items-center justify-center rounded-lg transition-colors ${
                    isDepositing || !depositAmount
                      ? 'bg-button-inactive text-gray-800 cursor-not-allowed'
                      : 'bg-button-primary text-white hover:opacity-90'
                  }`}
                  style={{ border: '1px solid var(--border-color)' }}
                >
                  {isDepositing ? "Depositing..." : "Deposit"}
                </button>
              </div>
            </div>

            {/* Transaction Hash */}
            {showDepositAlert && depositTxHash && (
              <div 
                className="fixed inset-0 z-50 flex items-end justify-end p-6"
                onClick={() => setDepositTxHash("")}
              >
                <div 
                  className="w-60 p-4 bg-green-100 border border-green-400 rounded-lg text-center shadow-lg"
                  onClick={(e) => e.stopPropagation()}
                >
                  <p className="text-[16px] font-semibold text-green-800">Deposit successful!</p>
                  <a
                    href={`${getExplorerUrl(currentChainId)}/tx/${depositTxHash}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-green-700 hover:text-green-800 hover:underline mt-2 inline-block"
                  >
                    View Transaction →
                  </a>
                </div>
              </div>
            )}
          </div>
          )}

          {error && (
            <div className="mt-3 p-3 bg-red-900/20 border border-red-500 rounded">
              <p className="text-[16px] text-red-500 font-semibold">Error:</p>
              <p className="text-[16px] text-red-400 mt-1">{error}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

