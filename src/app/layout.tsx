import type { Metadata, Viewport } from "next";
import { Space_Grotesk, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "BRIDGE — Daily Lateral-Thinking Signal Game",
  description:
    "Connect two unrelated ideas in 1–3 words. Deeper links score higher. 5 escalating spans every day.",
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
  themeColor: "#0B0D12",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetbrainsMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-dvh flex flex-col bg-[#0B0D12] text-[#F4F6FA] font-sans selection:bg-[#00F59B]/25 selection:text-[#F4F6FA] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
