import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Novo — Banking. Reimagined for Nigeria.",
  description: "Send money, save, invest, pay bills, and manage your finances — all in one Nigerian fintech app.",
  keywords: ["Nigerian fintech", "digital banking", "send money", "savings", "Novo"],
  icons: { icon: "/favicon.svg" },
  openGraph: {
    title: "Novo",
    description: "Banking. Reimagined for Nigeria.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
