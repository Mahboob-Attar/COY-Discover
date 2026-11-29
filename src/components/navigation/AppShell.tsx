"use client";

import { MotionConfig } from "framer-motion";
import { useState } from "react";
import { DiscoverScreen } from "@/components/discover/DiscoverScreen";
import { HomeScreen } from "@/components/home/HomeScreen";
import { BottomNav, type TabId } from "./BottomNav";

export function AppShell() {
  const [tab, setTab] = useState<TabId>("discover");

  return (
    // reducedMotion="user" makes every animation respect the OS "reduce motion" setting.
    <MotionConfig reducedMotion="user">
      <div className="app-column bg-paper relative mx-auto flex h-dvh w-full max-w-md flex-col overflow-hidden">
        <main className="relative min-h-0 flex-1">
          {tab === "home" ? <HomeScreen /> : <DiscoverScreen />}
        </main>
        <BottomNav active={tab} onChange={setTab} />
      </div>
    </MotionConfig>
  );
}
