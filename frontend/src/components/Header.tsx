"use client";

import { useAccount, useConnect, useDisconnect } from "wagmi";
import { useState, useEffect, useRef } from "react";
import { formatAddress, getExplorerUrl } from "@/lib/utils";
import { ABIs, getZenoTokenAddress, getZenoHubAddress } from "@/abi/contracts";
import { createMetaMaskSmartAccount } from "@/config/smartAccount";
import { encodeFunctionData, parseEther } from "viem";
import { sepolia } from "wagmi/chains";
import { monadTestnet } from "@/config/wagmi";
import Image from "next/image";
import Link from "next/link";

export default function Header() {
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors } = useConnect();
  const { disconnect } = useDisconnect();
  const [isWalletDropdownOpen, setIsWalletDropdownOpen] = useState(false);
  const [isNetworkDropdownOpen, setIsNetworkDropdownOpen] = useState(false);
  const [isFauceting, setIsFauceting] = useState(false);
  const [faucetTxHash, setFaucetTxHash] = useState("");
  const [showFaucetAlert, setShowFaucetAlert] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const networkDropdownRef = useRef<HTMLDivElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);

  const displayAddress = address;
  const rawChainId = chainId;
  // Only use supported chains (10143: Monad, 11155111: Sepolia)
  const displayChainId = rawChainId === 10143 || rawChainId === 11155111 ? rawChainId : null;

  const networks = [
    { id: 10143, name: 'Monad Testnet', icon: '/monad.svg' },
    { id: 11155111, name: 'Sepolia', icon: '/eth.svg' },
  ];

  const currentNetwork = networks.find(n => n.id === displayChainId) || networks[0];

  // Đóng dropdown khi click bên ngoài
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsWalletDropdownOpen(false);
      }
      if (networkDropdownRef.current && !networkDropdownRef.current.contains(event.target as Node)) {
        setIsNetworkDropdownOpen(false);
      }
    };

    if (isWalletDropdownOpen || isNetworkDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isWalletDropdownOpen, isNetworkDropdownOpen]);

  // Auto-hide faucet alert after 5 seconds
  useEffect(() => {
    if (showFaucetAlert) {
      const timer = setTimeout(() => {
        setShowFaucetAlert(false);
        setFaucetTxHash("");
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showFaucetAlert]);

  // Close alert when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (faucetTxHash && alertRef.current) {
        const target = event.target as HTMLElement;
        if (!alertRef.current.contains(target)) {
          setFaucetTxHash("");
        }
      }
    };

    if (faucetTxHash) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [faucetTxHash]);

  const handleSwitchChain = async (targetChainId: number) => {
    setIsNetworkDropdownOpen(false);
    try {
      // Dùng window.ethereum cho MetaMask Extension
      if (window.ethereum) {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: `0x${targetChainId.toString(16)}` }],
        });
      }
    } catch (error: unknown) {
      // Nếu chain chưa có trong wallet (error 4902), tự động add
      const err = error as { code?: number };
      if (err?.code === 4902) {
        const chainConfigs: Record<number, {
          chainId: string;
          chainName: string;
          nativeCurrency: { name: string; symbol: string; decimals: number };
          rpcUrls: string[];
          blockExplorerUrls: string[];
        }> = {
          10143: {
            chainId: '0x279f',
            chainName: 'Monad Testnet',
            nativeCurrency: { name: 'Monad', symbol: 'MON', decimals: 18 },
            rpcUrls: ['https://testnet-rpc.monad.xyz'],
            blockExplorerUrls: ['https://testnet.monadexplorer.com']
          },
          11155111: {
            chainId: '0xaa36a7',
            chainName: 'Sepolia Testnet',
            nativeCurrency: { name: 'Sepolia Ether', symbol: 'ETH', decimals: 18 },
            rpcUrls: ['https://ethereum-sepolia.publicnode.com'],
            blockExplorerUrls: ['https://sepolia.etherscan.io']
          }
        };
        
        try {
          await window.ethereum?.request({
            method: 'wallet_addEthereumChain',
            params: [chainConfigs[targetChainId]],
          });
        } catch (addError) {
          console.error('Failed to add chain:', addError);
        }
      }
    }
  };

  const copyAddress = () => {
    if (displayAddress) {
      navigator.clipboard.writeText(displayAddress);
      // Có thể thêm toast notification ở đây
    }
  };

  // Faucet function
  const handleFaucet = async () => {
    if (!isConnected || !displayChainId) {
      alert("Please connect wallet and select a supported network!");
      return;
    }

    setIsFauceting(true);
    try {
      const zenoTokenAddress = getZenoTokenAddress(displayChainId);
      const zenoHubAddress = getZenoHubAddress(displayChainId);
      if (!zenoTokenAddress) {
        throw new Error("ZenoToken not deployed on this network");
      }

      const { smartAccount, bundlerClient } = await createMetaMaskSmartAccount(displayChainId);

      const data = encodeFunctionData({
        abi: ABIs.ZenoToken,
        functionName: "faucet",
        args: [],
      });

      // Prepare calls array
      const calls = [
        {
          to: zenoTokenAddress as `0x${string}`,
          data,
          value: BigInt(0),
        },
      ];

      // Add ZenoHub record call if available
      if (zenoHubAddress) {
        const recordFaucetData = encodeFunctionData({
          abi: ABIs.ZenoHub,
          functionName: "recordFaucetClaim",
          args: [zenoTokenAddress as `0x${string}`, parseEther("1000")], // 1000 ZENO tokens
        });

        calls.push({
          to: zenoHubAddress as `0x${string}`,
          data: recordFaucetData,
          value: BigInt(0),
        });
      }

      // Prepare user operation
      const userOp = await bundlerClient.prepareUserOperation({
        account: smartAccount,
        calls,
      });

      // Override với minimum gas limits (force set để tránh gas = 0)
      // ZenoStake estimate cho Monad → cộng buffer 25%
      const callGasLimit = userOp.callGasLimit && userOp.callGasLimit > 0
        ? userOp.callGasLimit + (userOp.callGasLimit * BigInt(25) / BigInt(100))
        : BigInt(120000);
      const verificationGasLimit = userOp.verificationGasLimit && userOp.verificationGasLimit > 0
        ? userOp.verificationGasLimit + (userOp.verificationGasLimit * BigInt(25) / BigInt(100))
        : BigInt(1200000);
      const preVerificationGas = userOp.preVerificationGas && userOp.preVerificationGas > 0
        ? userOp.preVerificationGas + (userOp.preVerificationGas * BigInt(25) / BigInt(100))
        : BigInt(900000);
      
      // Update userOp với gas limits đã adjust
      userOp.callGasLimit = callGasLimit;
      userOp.verificationGasLimit = verificationGasLimit;
      userOp.preVerificationGas = preVerificationGas;

      // Sign user operation
      const signature = await smartAccount.signUserOperation(userOp);
      
      // Update userOp with signature
      userOp.signature = signature;

      // Send user operation
      const userOpHash = await bundlerClient.sendUserOperation(userOp);
      console.log("✅ Sent userOpHash:", userOpHash);

      // ⏳ Wait for bundler to include it in a transaction
      const receipt = await bundlerClient.waitForUserOperationReceipt({ hash: userOpHash });
      console.log("🧾 Full receipt:", receipt);

      const txHash = receipt?.receipt?.transactionHash;
      console.log("✅ Real txHash:", txHash);

      if (txHash) {
        setFaucetTxHash(txHash);
        setShowFaucetAlert(true);
      } else {
        console.error("Failed to fetch transaction hash");
      }
      } catch (error: unknown) {
      console.error("Faucet error:", error);
      alert(`Faucet failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsFauceting(false);
    }
  };

  return (
    <header className="w-full shadow-xl" style={{ backgroundColor: 'var(--primary-background)', borderBottom: '2px solid var(--border-color)' }}>
      <div className="w-full mx-auto py-5 px-5 flex items-center">
        {/* Logo */}
        <Link href="/" className="flex items-center hover:opacity-80 transition-opacity">
          <span className="text-white font-bold text-[32px] tracking-tight leading-none">
            ZenoStake
          </span>
        </Link>


        {/* Right Section */}
        <div className="ml-auto flex items-center gap-4">
          {isConnected && (
            <div className="relative" ref={networkDropdownRef}>
              <button
                onClick={() => setIsNetworkDropdownOpen(!isNetworkDropdownOpen)}
                className="h-[42px] w-[185px] px-[10px] text-[16px] bg-white/90 backdrop-blur-sm rounded-md text-gray-800 hover:bg-white transition-all duration-200 shadow-md flex items-center gap-2"
                style={{ border: '1px solid var(--border-color)' }}
              >
                <Image 
                  src={currentNetwork.icon} 
                  alt={currentNetwork.name} 
                  width={20} 
                  height={20}
                  className="w-5 h-5"
                />
                <span>{currentNetwork.name}</span>
                <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isNetworkDropdownOpen && (
                <div className="absolute right-0 mt-2 w-full bg-white/95 backdrop-blur-md rounded-md shadow-2xl overflow-hidden z-50"
                     style={{ border: '1px solid var(--border-color)' }}>
                  {networks.map((network) => (
                    <button
                      key={network.id}
                      onClick={() => handleSwitchChain(network.id)}
                      className={`w-full h-[42px] px-4 text-[16px] flex items-center gap-3 hover:bg-gray-100 transition-colors ${
                        network.id === displayChainId ? 'bg-gray-100' : ''
                      }`}
                    >
                      <Image 
                        src={network.icon} 
                        alt={network.name} 
                        width={20} 
                        height={20}
                        className="w-5 h-5"
                      />
                      <span className="text-gray-800">{network.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          
          <button
            onClick={handleFaucet}
            disabled={isFauceting}
            className={`h-[42px] text-[16px] transition-all duration-200 font-normal px-4 flex items-center justify-center rounded-md focus:outline-none shadow-md ${
              isFauceting
                ? 'bg-button-inactive text-gray-800 cursor-not-allowed'
                : 'text-white bg-button-primary hover:opacity-90'
            }`}
            style={{ border: '1px solid var(--border-color)' }}
          >
            {isFauceting ? "Minting..." : "Claim Faucet"}
          </button>
          
          {!isConnected ? (
            <button
              onClick={() => connect({ connector: connectors[0] })}
              className="h-[42px] px-6 text-[16px] bg-button-primary text-white font-semibold rounded-md hover:opacity-90 transition-all duration-200 shadow-md flex items-center justify-center"
              style={{ border: '1px solid var(--border-color)' }}
            >
              Connect Wallet
            </button>
          ) : displayAddress ? (
            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setIsWalletDropdownOpen(!isWalletDropdownOpen)}
                className="h-[42px] px-4 text-[16px] bg-button-primary text-white rounded-md hover:opacity-90 transition-all duration-200 shadow-md flex items-center justify-center"
                style={{ border: '1px solid var(--border-color)' }}
              >
                <span className="font-mono text-sm font-bold">{formatAddress(displayAddress)}</span>
              </button>
              
              {isWalletDropdownOpen && (
                <div className="absolute right-0 mt-2 w-[180px] bg-white/95 backdrop-blur-md rounded-md shadow-2xl overflow-hidden z-50"
                     style={{ border: '1px solid var(--border-color)' }}>
                  <div className="px-4 py-3"
                       style={{ borderBottom: '2px solid var(--border-color)' }}>
                    <div className="flex items-center justify-between">
                      <span className="text-[16px] text-gray-800 font-mono">{formatAddress(displayAddress)}</span>
                      <button
                        onClick={copyAddress}
                        className="p-1 hover:bg-gray-200 rounded-md transition-colors duration-200"
                        title="Copy"
                      >
                        <svg className="w-4 h-4 text-gray-500 hover:text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <div className="px-1.5 py-1.5">
                    <button
                      onClick={() => {
                        disconnect();
                        setIsWalletDropdownOpen(false);
                      }}
                      className="w-full h-8 px-4 text-[16px] bg-red-500/90 hover:bg-red-600 text-white font-semibold rounded-md transition-all duration-200 flex items-center justify-center border border-red-500/20"
                    >
                      Disconnect
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              onClick={() => disconnect()}
              className="h-[42px] px-6 text-[16px] bg-red-500 text-white font-semibold rounded-md hover:bg-red-600 transition-all duration-200 shadow-md flex items-center justify-center"
              style={{ border: '1px solid var(--border-color)' }}
            >
              Disconnect
            </button>
          )}
        </div>
      </div>
      
      {/* Faucet Success Alert */}
      {showFaucetAlert && faucetTxHash && (
        <div 
          className="fixed inset-0 z-50 flex items-end justify-end p-6"
          onClick={() => setFaucetTxHash("")}
        >
          <div 
            className="w-60 p-4 bg-green-100 border border-green-400 rounded-md-lg text-center shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[16px] font-semibold text-green-800">Faucet successful!</p>
            <a
              href={`${getExplorerUrl(displayChainId)}/tx/${faucetTxHash}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-green-700 hover:text-green-800 hover:underline mt-2 inline-block"
            >
              View Transaction →
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
