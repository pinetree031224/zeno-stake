"use client";

import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { wagmiConfig } from "@/config/wagmi";

const queryClient = new QueryClient();

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        {Array.isArray(children)
          ? children.map((child, idx) => <div key={idx}>{child}</div>)
          : children}
      </QueryClientProvider>
    </WagmiProvider>
  );
}
