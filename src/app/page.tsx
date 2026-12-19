import React, { Suspense } from "react";
import { SplashScreen } from "@/components/SplashScreen";

function SplashFallback() {
  return (
    <div className="bg-arcade-board flex min-h-dvh flex-col">
      <header className="h-14 w-full border-b-2 border-[#255C49] bg-[#0A221B]/95">
        <div className="mx-auto flex h-full max-w-xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 bg-[#F4C95D]" />
            <span className="font-pixel text-xs tracking-[0.12em] text-[#F4F6FA]">
              BRIDGE
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4">
        <span className="font-pixel text-[9px] tracking-[0.14em] text-[#F4C95D] uppercase">
          LOADING 16-BIT BOARD...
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
