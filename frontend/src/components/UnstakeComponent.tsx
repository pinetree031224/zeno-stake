"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount } from "wagmi";
import Image from "next/image";
import { createMetaMaskSmartAccount } from "@/config/smartAccount";
import { ABIs, getZenoTokenAddress, getZenoStakeAddress, getZenoHubAddress } from "@/abi/contracts";
import { getExplorerUrl } from "@/lib/utils";
import { parseEther, formatUnits, encodeFunctionData, createPublicClient, http } from "viem";
import { monadTestnet } from "@/config/wagmi";
import { sepolia } from "wagmi/chains";

export function UnstakeComponent() {
  const { chainId, isConnected, address } = useAccount();

  const supportedChainId = chainId === 10143 || chainId === 11155111 ? chainId : null;

  const [unstakeAmount, setUnstakeAmount] = useState("");
  const [isUnstaking, setIsUnstaking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const [unstakeTxHash, setUnstakeTxHash] = useState("");
  const [showSuccessAlert, setShowSuccessAlert] = useState(false);
  const [stakedBalance, setStakedBalance] = useState("0");
  const [totalStaked, setTotalStaked] = useState("0");

  const zenoTokenAddress = supportedChainId ? getZenoTokenAddress(supportedChainId) : null;
  const zenoStakeAddress = supportedChainId ? getZenoStakeAddress(supportedChainId) : null;
  const zenoHubAddress = supportedChainId ? getZenoHubAddress(supportedChainId) : null;

  // Auto-hide success alert after 5 seconds
  useEffect(() => {
    if (showSuccessAlert) {
      const timer = setTimeout(() => {
        setShowSuccessAlert(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showSuccessAlert]);

  // ===== Slider Functions =====
  const handleSliderChange = (percentage: number) => {
    const amount = (parseFloat(stakedBalance) * percentage / 100).toString();
    setUnstakeAmount(amount);
  };

  // Tính percentage từ amount hiện tại
  const getCurrentPercentage = () => {
    if (!unstakeAmount || !stakedBalance) return 0;
    const amount = parseFloat(unstakeAmount);
    const balance = parseFloat(stakedBalance);
    if (balance === 0) return 0;
    return Math.min(100, Math.max(0, (amount / balance) * 100));
  };

  const handleSliderClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const percentage = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    handleSliderChange(percentage);
  };

  const handleSliderMouseDown = () => {
    setIsDragging(true);
  };

  const handleSliderMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isDragging) {
      handleSliderClick(e);
    }
  };

  const handleSliderMouseUp = () => {
    setIsDragging(false);
  };

  // ===== Load Balances =====
  const loadBalances = useCallback(async () => {
    if (!supportedChainId || !zenoTokenAddress || !zenoStakeAddress || !address || typeof address !== 'string') {
      console.log("❌ Missing required data:", { supportedChainId, zenoTokenAddress, zenoStakeAddress, address });
      return;
    }

    try {
      const { smartAccount } = await createMetaMaskSmartAccount(supportedChainId);
      const smartAccountAddress = smartAccount.address;
      
      console.log("🔍 Loading balances for Smart Account:", smartAccountAddress);

      const publicClient = createPublicClient({
        chain: supportedChainId === 11155111 ? sepolia : monadTestnet,
        transport: http(),
      });

      const [tokenBal, stakedBal, total] = await Promise.all([
        publicClient.readContract({
          address: zenoTokenAddress as `0x${string}`,
          abi: ABIs.ZenoToken,
          functionName: "balanceOf",
          args: [smartAccountAddress],
        }),
        publicClient.readContract({
          address: zenoStakeAddress as `0x${string}`,
          abi: ABIs.ZenoStake,
          functionName: "stakedOf",
          args: [smartAccountAddress],
        }),
        publicClient.readContract({
          address: zenoStakeAddress as `0x${string}`,
          abi: ABIs.ZenoStake,
          functionName: "totalStaked",
        }),
      ]);

      console.log("💰 Token Balance:", formatUnits(tokenBal, 18), "ZENO");
      console.log("🏦 Staked Balance:", formatUnits(stakedBal, 18), "ZENO");

      setStakedBalance(formatUnits(stakedBal, 18));
      setTotalStaked(formatUnits(total, 18));
    } catch (err) {
      console.error("❌ Failed to load balances:", err);
    }
  }, [supportedChainId, zenoTokenAddress, zenoStakeAddress, address]);

  // ===== Unstake =====
  const handleUnstake = useCallback(async () => {
    if (!supportedChainId || !zenoStakeAddress || !unstakeAmount) {
      setError("Please fill in all required fields!");
      return;
    }

    setIsUnstaking(true);
    setError(null);

    try {
      const { smartAccount, bundlerClient } = await createMetaMaskSmartAccount(supportedChainId);

      const withdrawData = encodeFunctionData({
        abi: ABIs.ZenoStake,
        functionName: "withdraw",
        args: [parseEther(unstakeAmount)],
      });

      // Prepare calls array
      const calls = [
        {
          to: zenoStakeAddress as `0x${string}`,
          data: withdrawData,
          value: BigInt(0),
        },
      ];

      // Add ZenoHub record call if available
      if (zenoHubAddress) {
        const recordUnstakeData = encodeFunctionData({
          abi: ABIs.ZenoHub,
          functionName: "recordUnstake",
          args: [zenoTokenAddress as `0x${string}`, parseEther(unstakeAmount)],
        });

        calls.push({
          to: zenoHubAddress as `0x${string}`,
          data: recordUnstakeData,
          value: BigInt(0),
        });
      }

      // Prepare user operation
      const userOp = await bundlerClient.prepareUserOperation({
        account: smartAccount,
        calls,
      });

      // Override với minimum gas limits (fallback nếu estimate quá thấp)
      // ZenoStake estimate cho Monad → cộng buffer 25%
      const callGasLimit = userOp.callGasLimit 
        ? userOp.callGasLimit + (userOp.callGasLimit * BigInt(25) / BigInt(100))
        : BigInt(250000);
      const verificationGasLimit = userOp.verificationGasLimit
        ? userOp.verificationGasLimit + (userOp.verificationGasLimit * BigInt(25) / BigInt(100))
        : BigInt(1200000);
      const preVerificationGas = userOp.preVerificationGas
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
        setUnstakeTxHash(txHash);
        setShowSuccessAlert(true);
        setUnstakeAmount("");
      } else {
        setError("Failed to fetch transaction hash");
      }

      setTimeout(loadBalances, 4000);
    } catch (err) {
      console.error("Unstake failed:", err);
      setError("Unstake transaction failed");
    } finally {
      setIsUnstaking(false);
    }
  }, [supportedChainId, zenoStakeAddress, unstakeAmount, loadBalances, zenoHubAddress, zenoTokenAddress]);

  useEffect(() => {
    loadBalances();
    const timer = setInterval(loadBalances, 10000);
    return () => clearInterval(timer);
  }, [loadBalances]);

  // ===== UI =====
  if (!isConnected)
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-6 bg-white rounded-lg shadow-lg">
        <Image src="/monad.svg" alt="Monad" width={64} height={64} className="mx-auto mb-4" />
        <h2 className="text-2xl font-bold text-gray-800 mb-2">Connect Wallet</h2>
        <p className="text-gray-600">Please connect your wallet to start unstaking ZENO tokens</p>
      </div>
    );

  if (!supportedChainId)
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] p-6 bg-white rounded-lg shadow-lg">
        <h2 className="text-2xl font-bold text-red-600 mb-2">Unsupported Network</h2>
        <p className="text-gray-600">Please switch to Sepolia or Monad testnet</p>
      </div>
    );

  return (
    <div className="mx-auto p-6 rounded-lg shadow-lg" style={{ backgroundColor: 'var(--card-background)', border: '2px solid var(--border-color)' }}>
      {/* Header */}
      <div className="mb-4">
        <h2 className="heading-2" style={{ color: 'var(--text-primary)' }}>Unstake ZENO</h2>
      </div>

      {/* Balances */}
      <div className="grid grid-cols-2 gap-4 mb-6">
        {/* TVL */}
        <div className="p-3 rounded-lg text-center" style={{ backgroundColor: 'var(--balance-background)' }}>
          <p className="smallTextSize" style={{ color: 'var(--text-secondary)' }}>Total Value Locked</p>
          <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{parseFloat(totalStaked).toFixed(2)} ZENO</p>
        </div>
        
        {/* Staked Balance */}
        <div className="p-3 rounded-lg text-center" style={{ backgroundColor: 'var(--balance-background)' }}>
          <p className="smallTextSize" style={{ color: 'var(--text-secondary)' }}>Staked Balance</p>
          <p className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{parseFloat(stakedBalance).toFixed(2)} ZENO</p>
        </div>
      </div>

      {/* Wallet Balance */}
      <div className="flex items-center justify-end gap-2 mb-4" style={{ color: 'var(--text-secondary)' }}>
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
        </svg>
        <span className="smallTextSize font-medium">{parseFloat(stakedBalance).toFixed(4)} ZENO</span>
      </div>

      {/* Input */}
      <div className="mb-4">
        <div className="relative">
          <div className="flex items-center rounded-xl p-4 shadow-sm" style={{ backgroundColor: 'var(--balance-background)', border: '2px solid var(--border-color)' }}>
            {/* Token Selector */}
            <div className="flex items-center gap-3 mr-4">
              <div className="w-8 h-8 bg-purple-600 rounded-full flex items-center justify-center">
                <span className="text-white font-bold text-sm">Z</span>
              </div>
              <div>
                <div className="font-semibold" style={{ color: 'var(--text-primary)' }}>ZENO</div>
                <div className="smallTextSize" style={{ color: 'var(--text-secondary)' }}>ZenoToken</div>
              </div>
            </div>
            
            {/* Input */}
            <div className="flex-1">
              <input
                type="number"
                value={unstakeAmount ? parseFloat(unstakeAmount).toFixed(2) : ''}
                onChange={(e) => setUnstakeAmount(e.target.value)}
                placeholder="0.0"
                className="w-full text-right text-2xl font-semibold bg-transparent border-none outline-none placeholder-gray-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                style={{ color: 'var(--text-primary)' }}
              />
            </div>
            
            {/* MAX Button */}
            <button
              onClick={() => setUnstakeAmount(stakedBalance)}
              className="ml-4 px-2 py-1 bg-teal-500 text-white rounded-lg font-semibold hover:bg-teal-600 transition-colors text-xs"
            >
              MAX
            </button>
          </div>
        </div>
        
        {/* Slider */}
        <div className="mt-4">
          <div 
            className="relative cursor-pointer"
            onClick={handleSliderClick}
            onMouseDown={handleSliderMouseDown}
            onMouseMove={handleSliderMouseMove}
            onMouseUp={handleSliderMouseUp}
            onMouseLeave={handleSliderMouseUp}
          >
            {/* Slider Track */}
            <div className="h-2 bg-gradient-to-r from-purple-600 to-teal-500 rounded-full">
              <div 
                className="h-2 bg-teal-400 rounded-full transition-all duration-200"
                style={{ width: `${getCurrentPercentage()}%` }}
              ></div>
            </div>
            
            {/* Slider Thumb */}
            <div 
              className="absolute top-1/2 transform -translate-y-1/2 w-4 h-4 bg-teal-400 rounded-full border-2 border-white shadow-lg cursor-pointer hover:bg-teal-300 transition-colors"
              style={{ left: `calc(${getCurrentPercentage()}% - 8px)` }}
            ></div>
          </div>
          
          {/* Percentage Labels */}
          <div className="flex justify-between mt-2 text-sm text-teal-500">
            <span 
              className="cursor-pointer hover:text-teal-600"
              onClick={() => handleSliderChange(0)}
            >0%</span>
            <span 
              className="cursor-pointer hover:text-teal-600"
              onClick={() => handleSliderChange(25)}
            >25%</span>
            <span 
              className="cursor-pointer hover:text-teal-600"
              onClick={() => handleSliderChange(50)}
            >50%</span>
            <span 
              className="cursor-pointer hover:text-teal-600"
              onClick={() => handleSliderChange(75)}
            >75%</span>
            <span 
              className="cursor-pointer hover:text-teal-600"
              onClick={() => handleSliderChange(100)}
            >100%</span>
          </div>
        </div>
      </div>

      {/* Button */}
      <div className="mb-4">
        <button
          onClick={handleUnstake}
          disabled={isUnstaking || !unstakeAmount || parseFloat(unstakeAmount) <= 0}
          className="w-full px-4 py-3 text-white rounded-lg font-semibold hover:opacity-90 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
          style={{ backgroundColor: 'var(--button-primary)' }}
        >
          {isUnstaking ? "Unstaking..." : "Unstake"}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
          <p className="text-red-600 text-sm">{error}</p>
        </div>
      )}

      {/* Success Alert */}
      {showSuccessAlert && unstakeTxHash && (
        <div 
          className="fixed inset-0 z-50 flex items-end justify-end p-6"
          onClick={() => setShowSuccessAlert(false)}
        >
          <div 
            className="w-60 p-4 bg-green-100 border border-green-400 rounded-lg text-center shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <p className="text-[16px] font-semibold text-green-800">Unstake successful!</p>
            <a
              href={`${getExplorerUrl(supportedChainId)}/tx/${unstakeTxHash}`}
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
  );
}
