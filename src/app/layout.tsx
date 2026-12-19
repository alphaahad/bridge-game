import type { Metadata, Viewport } from "next";
import { Press_Start_2P, Space_Mono } from "next/font/google";
import "./globals.css";

const pressStart2P = Press_Start_2P({
  variable: "--font-press-start",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

const spaceMono = Space_Mono({
  variable: "--font-space-mono",
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "BRIDGE — Daily Lateral-Thinking Game",
  description:
    "Connect two unrelated ideas in 1–3 words. Deeper links score higher. 5 daily rounds + 126,756 endless pairs.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "BRIDGE",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#1A0B2E",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${pressStart2P.variable} ${spaceMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col bg-[#1A0B2E] text-[#F8F5FF] font-mono selection:bg-[#FF2E93]/30 selection:text-[#FFFFFF] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
