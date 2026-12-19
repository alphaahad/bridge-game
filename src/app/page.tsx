import React, { Suspense } from "react";
import { SplashScreen } from "@/components/SplashScreen";

function SplashFallback() {
  return (
    <div className="bg-arcade-board flex min-h-dvh flex-col">
      <header className="h-13 w-full border-b border-[#4D2480] bg-[#1A0B2E]/95">
        <div className="mx-auto flex h-full max-w-xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 bg-[#FF2E93]" />
            <span className="font-pixel text-xs tracking-[0.12em] text-[#F8F5FF]">
              BRIDGE
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4">
        <span className="font-pixel text-[9px] tracking-[0.14em] text-[#C4B5DC] uppercase">
          LOADING...
        </span>
      </main>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<SplashFallback />}>
      <SplashScreen />
    </Suspense>
  );
}
