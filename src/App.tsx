import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { Header, type Tab, TABS } from "./components/Header";
import { BoardPage } from "./components/BoardPage";
import { PartnershipsPage } from "./components/PartnershipsPage";
import { WhiteboardPage } from "./components/WhiteboardPage";
import { GrowthPage } from "./components/GrowthPage";
import { InboxPage } from "./components/InboxPage";
import { ProjectsPage } from "./components/ProjectsPage";
import { AgentsPage } from "./components/AgentsPage";

function readTab(): Tab {
  const t = new URLSearchParams(window.location.search).get("tab");
  return (TABS.find((x) => x.id === t)?.id ?? "board") as Tab;
}

export default function App() {
  const [tab, setTabState] = useState<Tab>(readTab);
  const setTab = useCallback((next: Tab) => {
    setTabState(next);
    const url = new URL(window.location.href);
    if (next === "board") url.searchParams.delete("tab");
    else url.searchParams.set("tab", next);
    window.history.pushState({}, "", url);
  }, []);

  useEffect(() => {
    const onPop = () => setTabState(readTab());
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // Seed demo data the first time this deployment is opened.
  const seedStatus = useQuery(api.seed.status);
  const runSeed = useMutation(api.seed.run);
  const seeding = useRef(false);
  useEffect(() => {
    if (seedStatus && !seedStatus.seeded && !seeding.current) {
      seeding.current = true;
      void runSeed({}).finally(() => (seeding.current = false));
    }
  }, [seedStatus, runSeed]);

  const page = useMemo(() => {
    switch (tab) {
      case "partnerships":
        return <PartnershipsPage />;
      case "whiteboard":
        return <WhiteboardPage />;
      case "growth":
        return <GrowthPage />;
      case "inbox":
        return <InboxPage />;
      case "projects":
        return <ProjectsPage />;
      case "agents":
        return <AgentsPage />;
      default:
        return <BoardPage />;
    }
  }, [tab]);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:shadow"
      >
        Skip to content
      </a>
      <Header tab={tab} onTabChange={setTab} />
      <main id="main" className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6">
        {seedStatus === undefined ? (
          <p className="text-fg-3" aria-live="polite">
            Connecting to Convex…
          </p>
        ) : (
          page
        )}
      </main>
    </div>
  );
}
