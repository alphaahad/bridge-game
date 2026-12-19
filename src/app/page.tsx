import React, { Suspense } from "react";
import { SplashScreen } from "@/components/SplashScreen";

function SplashFallback() {
  return (
    <div className="bg-arcade-board flex min-h-dvh flex-col">
      <header className="h-13 w-full border-b border-[#36322D] bg-[#161513]/95">
        <div className="mx-auto flex h-full max-w-xl items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 bg-[#E0AF4B]" />
            <span className="font-pixel text-xs tracking-[0.12em] text-[#F2EDE4]">
              BRIDGE
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4">
        <span className="font-pixel text-[9px] tracking-[0.14em] text-[#9C968C] uppercase">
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
