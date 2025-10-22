import "./globals.css";
import Providers from "./providers";
import Header from "@/components/Header";
import Sidebar from "@/components/Sidebar";

export const metadata = {
  title: "ZenoStake - Smart Account Staking",
  description: "ZenoStake - The ultimate Smart Account platform for token staking. Execute gasless transactions and stake tokens with ease.",
};

export const dynamic = 'force-dynamic';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://api.fontshare.com/v2/css?f[]=satoshi@1,900,700,500,301,701,300,501,401,901,400&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-screen text-white" style={{ backgroundColor: 'var(--primary-background)' }} suppressHydrationWarning={true}>
        <Providers>
          <div className="flex flex-col min-h-screen">
            {/* Header full width */}
            <Header />
            
            <div className="flex flex-1" style={{ backgroundColor: 'var(--primary-background)' }}>
              {/* Sidebar */}
              <Sidebar />
              
              {/* Main Content Area */}
              <main className="flex-1 py-12 overflow-auto" style={{ backgroundColor: 'var(--primary-background)' }}>
                {children}
              </main>
            </div>
          </div>
        </Providers>
      </body>
    </html>
  );
}
