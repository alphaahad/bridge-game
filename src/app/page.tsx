import React, { Suspense } from "react";
import { SplashScreen } from "@/components/SplashScreen";

function SplashFallback() {
  return (
    <div className="bg-signal-grid flex min-h-dvh flex-col">
      <header className="h-13 w-full border-b border-[#252B3B] bg-[#0B0D12]/90">
        <div className="mx-auto flex h-full max-w-xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#00F59B]" />
            <span className="font-mono text-sm font-bold tracking-[0.22em] text-[#F4F6FA]">
              BRIDGE
            </span>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4">
        <span className="font-mono text-xs tracking-[0.18em] text-[#8892A8] uppercase">
          INITIALIZING SIGNAL BOARD...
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
