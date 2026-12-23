import React, { useEffect } from "react";
import { Footer } from "./components/common/Footer";
import { Header } from "./components/common/Header";
import { LockModal } from "./components/common/LockModal";
import { ProfileGateBar } from "./components/common/ProfileGateBar";
import { Toast, TooltipPopover } from "./components/common/TooltipPopover";
import { DataView } from "./components/data/DataView";
import { ExploreView } from "./components/explore/ExploreView";
import { HomeView } from "./components/home/HomeView";
import { ProfileView } from "./components/profile/ProfileView";
import { ResultsView } from "./components/results/ResultsView";
import { WorldView } from "./components/world/WorldView";
import { AppProvider, buildRoutePath, useApp } from "./context/AppContext";
import { cname } from "./utils/formatters";

function AppShell() {
  const { view, profile, profileComplete, showAdmin } = useApp();

  let activeView = view;
  if (activeView === "data" && !showAdmin) {
    activeView = profileComplete ? "explore" : "profile";
  }
  if ((activeView === "explore" || activeView === "results") && !profileComplete) {
    activeView = "profile";
  }
  if (activeView === "results" && !profile.dest) {
    activeView = "explore";
  }

  useEffect(() => {
    const titles = {
      home: "Global Investment Explorer",
      profile: "My Profile | Global Investment Explorer",
      explore: "Explore Countries | Global Investment Explorer",
      results: `${cname(profile.dest)} | Global Investment Explorer`,
      world: "World Overview | Global Investment Explorer",
      data: "Data & Coverage | Global Investment Explorer",
    };
    document.title = titles[activeView] || "Global Investment Explorer";

    // Sync clean URL path with active view (supports direct links & back/forward)
    const targetPath = buildRoutePath(activeView, profile.dest);
    const currentPath = window.location.pathname.replace(/\/+$/, "") || "/";
    if (currentPath.toLowerCase() !== targetPath.toLowerCase()) {
      const shouldReplace = currentPath === "/" || activeView !== view;
      const hash = activeView === "data" && window.location.hash === "#admin" ? "#admin" : "";
      if (shouldReplace) {
        window.history.replaceState({ view: activeView, dest: profile.dest || null }, "", targetPath + hash);
      } else {
        window.history.pushState({ view: activeView, dest: profile.dest || null }, "", targetPath + hash);
      }
    }
  }, [activeView, profile.dest, view]);

  return (
    <>
      <Header />
      <main id="main-content" className="app-main">
        <ProfileGateBar />
        {activeView === "home" && <HomeView />}
        {activeView === "profile" && <ProfileView />}
        {activeView === "explore" && <ExploreView />}
        {activeView === "results" && <ResultsView />}
        {activeView === "world" && <WorldView />}
        {activeView === "data" && <DataView />}
        <Footer />
      </main>
      <LockModal />
      <Toast />
      <TooltipPopover />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
