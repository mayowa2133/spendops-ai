import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Providers from "./providers";
import OrgSwitcher from "@/components/org-switcher";
import AuthGate from "@/components/auth-gate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SpendOps AI",
  description: "Spend control + automation platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} min-h-screen bg-zinc-50 text-zinc-950 antialiased`}
      >
        <Providers>
          <AuthGate />
          <div className="flex min-h-screen flex-col">
            <header className="border-b border-zinc-200 bg-white">
              <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-4">
                <Link href="/" className="text-lg font-semibold">
                  SpendOps AI
                </Link>
                <nav className="flex items-center gap-6 text-sm text-zinc-600">
                  <OrgSwitcher />
                  <Link href="/orgs" className="hover:text-zinc-900">
                    Orgs
                  </Link>
                  <Link href="/audit" className="hover:text-zinc-900">
                    Audit
                  </Link>
                  <Link href="/login" className="hover:text-zinc-900">
                    Login
                  </Link>
                  <Link href="/transactions" className="hover:text-zinc-900">
                    Transactions
                  </Link>
                  <Link href="/receipts" className="hover:text-zinc-900">
                    Receipts
                  </Link>
                  <Link href="/approvals" className="hover:text-zinc-900">
                    Approvals
                  </Link>
                  <Link href="/policies" className="hover:text-zinc-900">
                    Policies
                  </Link>
                  <Link href="/exports" className="hover:text-zinc-900">
                    Exports
                  </Link>
                </nav>
              </div>
            </header>
            <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">
              {children}
            </main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
