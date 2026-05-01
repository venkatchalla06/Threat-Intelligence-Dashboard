import type { Metadata } from "next";
import "./globals.css";
import Sidebar from "@/components/layout/Sidebar";
import { ToastProvider } from "@/components/ui/Toast";
import { NextAuthProvider } from "@/components/auth/SessionProvider";

export const metadata: Metadata = {
  title: "NextGen TIP — Threat Intelligence Platform",
  description: "Enterprise-grade Threat Intelligence Platform for analyzing IOCs, threat actors, and global campaigns.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="flex h-screen overflow-hidden bg-[#f8f9fa]" suppressHydrationWarning>
        <NextAuthProvider>
          <ToastProvider>
            <Sidebar />
            <div className="flex flex-1 flex-col overflow-hidden">
              <main className="flex-1 overflow-y-auto p-6">
                {children}
              </main>
            </div>
          </ToastProvider>
        </NextAuthProvider>
      </body>
    </html>
  );
}
