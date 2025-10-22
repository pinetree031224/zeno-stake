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
  const [currentChainId, setCurrentChainId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // Deposit states
  const [depositAmount, setDepositAmount] = useState("");
  const [isDepositing, setIsDepositing] = useState(false);
  const [depositTxHash, setDepositTxHash] = useState("");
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
    <div className="p-6 rounded shadow-lg" style={{ backgroundColor: 'var(--card-background)', border: '2px solid var(--border-color)' }}>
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
            className={`h-10 px-4 button-text flex items-center justify-center rounded transition-colors ${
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
                <span className="bodyTextSize" style={{ color: 'var(--text-primary)' }}>Deployed</span>
              </div>
            </div>
          </div>
          

          {!isDeployed && (
            <div className="space-y-3 mb-4">
              <p className="text-gray-800 text-[16px]">
                <strong>Step 2:</strong> Deploy Smart Account to {getChainName(currentChainId)}
              </p>
              <button
                onClick={handleDeploy}
                disabled={isDeploying}
                className={`w-full h-10 px-4 text-[16px] font-semibold flex items-center justify-center rounded transition-colors ${
                  isDeploying
                    ? 'bg-button-inactive text-gray-800 cursor-not-allowed'
                    : 'bg-button-primary text-white hover:opacity-90'
                }`}
              >
                {isDeploying ? "Deploying..." : "Deploy Smart Account"}
              </button>
              <p className="text-xs text-gray-800 opacity-60">
                💡 Deployed via standard transaction. EOA wallet pays gas.
              </p>
            </div>
          )}

          {isDeployed && deployTxHash && (
            <div className="mb-4">
              <a
                href={`${getExplorerUrl(currentChainId)}/tx/${deployTxHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-400 hover:text-blue-300 underline text-[16px]"
              >
                View Transaction →
              </a>
            </div>
          )}

          {/* Deposit to Smart Account */}
          <div className="mt-6 pt-6" style={{ borderTop: '2px solid var(--border-color)' }}>
            
            {/* Row: Token with input and Deposit */}
            <div className="grid grid-cols-2 gap-3 mb-3">
               {/* Token Selector with Input */}
               <div className="relative token-dropdown">
                 <div className="flex justify-between items-center mb-2">
                   <label className="text-sm text-gray-400">Token</label>
                   <div className="flex items-center gap-2">
                     <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                     </svg>
                     <span className="text-xs text-gray-500 font-bold">
                       {parseFloat(eoaBalance).toFixed(2)}
                     </span>
                   </div>
                 </div>
                 <div className="w-full h-10 px-3 bg-button-inactive rounded text-gray-800 text-[16px] font-semibold flex items-center gap-2 shadow-md"
                      style={{ border: '2px solid var(--border-color)' }}>
                   <Image
                     src={availableTokens[0].icon}
                     alt={availableTokens[0].symbol}
                     width={20}
                     height={20}
                     className="w-5 h-5"
                   />
                   <span>{availableTokens[0].symbol}</span>
                   <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                   </svg>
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
                  className={`w-full h-10 px-4 text-[16px] font-semibold flex items-center justify-center rounded transition-colors ${
                    isDepositing || !depositAmount
                      ? 'bg-button-inactive text-gray-800 cursor-not-allowed'
                      : 'bg-button-primary text-white hover:opacity-90'
                  }`}
                >
                  {isDepositing ? "Depositing..." : "Deposit"}
                </button>
              </div>
            </div>

            {/* Transaction Hash */}
            {depositTxHash && (
              <div ref={depositAlertRef} className="p-3 bg-green-900/20 border border-green-500 rounded text-center">
                <p className="text-[16px] text-black">Deposit successful!</p>
                <a
                  href={`${getExplorerUrl(currentChainId)}/tx/${depositTxHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-gray-600 hover:text-gray-700 underline mt-2 inline-block"
                >
                  View Transaction →
                </a>
              </div>
            )}
          </div>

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

