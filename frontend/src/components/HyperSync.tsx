"use client";

import { useState, useEffect } from "react";
import { formatEther } from "viem";

type EventRecord = {
  user: string;
  token: string;
  amount: string;
  timestamp: string;
};

export default function HyperSync() {
  const [data, setData] = useState<{
    FaucetClaimed: EventRecord[];
    TokenStaked: EventRecord[];
    TokenUnstaked: EventRecord[];
  }>({
    FaucetClaimed: [],
    TokenStaked: [],
    TokenUnstaked: [],
  });

  const [currentChainId, setCurrentChainId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  // Combine all events into one array
  const allEvents = [
    ...data.FaucetClaimed.map(event => ({ ...event, type: 'faucet' as const })),
    ...data.TokenStaked.map(event => ({ ...event, type: 'stake' as const })),
    ...data.TokenUnstaked.map(event => ({ ...event, type: 'unstake' as const }))
  ].sort((a, b) => Number(b.timestamp) - Number(a.timestamp)); // Sort by timestamp desc

  // Pagination logic
  const itemsPerPage = 5;
  const totalPages = Math.ceil(allEvents.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentEvents = allEvents.slice(startIndex, endIndex);

  // Get current chain ID
  useEffect(() => {
    if (window.ethereum) {
      window.ethereum.request({ method: 'eth_chainId' }).then((chainId: unknown) => {
        if (typeof chainId === 'string') {
          setCurrentChainId(parseInt(chainId, 16));
        }
      });
    }
  }, []);

  // Fetch data from Envio API
  useEffect(() => {
    const fetchData = async () => {
      if (!currentChainId) return;

      setLoading(true);
      setError(null);

      try {
        // Determine the correct API endpoint based on chain ID
        let apiUrl = '';
        if (currentChainId === 10143) {
          // Monad testnet - HyperIndex
          apiUrl = 'https://indexer.dev.hyperindex.xyz/fa7bbb8/v1/graphql';
        } else if (currentChainId === 11155111) {
          // Sepolia testnet - HyperIndex
          apiUrl = 'https://indexer.dev.hyperindex.xyz/fa7bbb8/v1/graphql';
        } else {
          throw new Error(`Unsupported chain ID: ${currentChainId}`);
        }

        // GraphQL query for ZenoHub events
        const query = `
          query GetZenoHubEvents {
            ZenoHub_FaucetClaimed(order_by: { timestamp: desc }) {
              user
              token
              amount
              timestamp
            }
            ZenoHub_TokenStaked(order_by: { timestamp: desc }) {
              user
              token
              amount
              timestamp
            }
            ZenoHub_TokenUnstaked(order_by: { timestamp: desc }) {
              user
              token
              amount
              timestamp
            }
          }
        `;

        const response = await fetch(apiUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            query
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();
        
        if (result.errors) {
          throw new Error(`GraphQL errors: ${JSON.stringify(result.errors)}`);
        }

        setData({
          FaucetClaimed: result.data.ZenoHub_FaucetClaimed || [],
          TokenStaked: result.data.ZenoHub_TokenStaked || [],
          TokenUnstaked: result.data.ZenoHub_TokenUnstaked || []
        });
      } catch (err) {
        console.error('Error fetching HyperSync data:', err);
        setError(err instanceof Error ? err.message : 'Unknown error occurred');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [currentChainId]);

  const formatAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const formatAmount = (amount: string) => {
    // Convert from wei to ether using viem's formatEther
    const etherAmount = parseFloat(formatEther(BigInt(amount)));
    
    if (etherAmount >= 1000000) {
      return `${(etherAmount / 1000000).toFixed(2)}M`;
    } else if (etherAmount >= 1000) {
      return `${(etherAmount / 1000).toFixed(2)}K`;
    } else {
      return etherAmount.toFixed(2);
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(parseInt(timestamp) * 1000);
    return date.toLocaleString();
  };

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'faucet':
        return (
          <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        );
      case 'stake':
        return (
          <svg className="w-4 h-4 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        );
      case 'unstake':
        return (
          <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
        );
      default:
        return null;
    }
  };

  const getEventLabel = (type: string) => {
    switch (type) {
      case 'faucet':
        return 'Faucet Claimed';
      case 'stake':
        return 'Token Staked';
      case 'unstake':
        return 'Token Unstaked';
      default:
        return 'Unknown';
    }
  };

  if (loading) {
    return (
      <div className="p-7 rounded-xl shadow-lg" style={{ backgroundColor: 'var(--card-background)', border: '2px solid var(--border-color)' }}>
        <h3 className="heading-2 mb-4" style={{ color: 'var(--text-primary)' }}>
          HyperSync Tracker
        </h3>
        <div className="flex items-center justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white"></div>
          <span className="ml-3 text-white">Loading events...</span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-7 rounded-xl shadow-lg" style={{ backgroundColor: 'var(--card-background)', border: '2px solid var(--border-color)' }}>
        <h3 className="heading-2 mb-4" style={{ color: 'var(--text-primary)' }}>
          HyperSync Tracker
        </h3>
        <div className="text-center py-8">
          <p className="text-red-400 mb-2">Error loading data</p>
          <p className="text-gray-400 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-7 rounded-xl shadow-lg" style={{ backgroundColor: 'var(--card-background)', border: '2px solid var(--border-color)' }}>
      <h3 className="heading-2 mb-4" style={{ color: 'var(--text-primary)' }}>
        HyperSync Tracker
      </h3>

      {currentEvents.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-gray-400">No events found</p>
        </div>
      ) : (
        <>
          <div className="space-y-3 mb-6">
            {currentEvents.map((event, index) => (
              <div
                key={`${event.type}-${event.timestamp}-${index}`}
                className="flex items-center justify-between p-3 rounded-lg"
                style={{ backgroundColor: 'var(--balance-background)' }}
              >
                <div className="flex items-center gap-3">
                  {getEventIcon(event.type)}
                  <div>
                    <p className="text-white font-semibold">{getEventLabel(event.type)}</p>
                    <p className="text-gray-400 text-sm">
                      {formatAddress(event.user)} • {formatTimestamp(event.timestamp)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-white font-semibold">{formatAmount(event.amount)} ZENO</p>
                  <p className="text-gray-400 text-sm">Token: {formatAddress(event.token)}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="px-3 py-1 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: 'var(--button-primary)', color: 'white' }}
              >
                Previous
              </button>
              
              <span className="text-gray-400 text-sm">
                Page {currentPage} of {totalPages}
              </span>
              
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="px-3 py-1 rounded text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                style={{ backgroundColor: 'var(--button-primary)', color: 'white' }}
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
