import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/AuthContext";
import { HistoryProvider } from "@/lib/HistoryContext";
import Header from "@/components/Header";
import AppShell from "@/components/AppShell";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ThyroBalance",
  description: "Evidence-based levothyroxine dosing using TSH levels, body weight, and clinical guidelines",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AppShell>
          <AuthProvider>
            <HistoryProvider>
              <Header />
              {children}
            </HistoryProvider>
          </AuthProvider>
        </AppShell>
      </body>
    </html>
  );
}
