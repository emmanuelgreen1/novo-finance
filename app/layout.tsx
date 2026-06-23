import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Relovut NG — Banking. Reimagined for Nigeria.",
  description: "Send money, save, invest, pay bills, and manage your finances — all in one Nigerian fintech app.",
  keywords: ["Nigerian fintech", "digital banking", "send money", "savings", "Relovut"],
  openGraph: {
    title: "Relovut NG",
    description: "Banking. Reimagined for Nigeria.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geist.variable} scroll-smooth`}>
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
