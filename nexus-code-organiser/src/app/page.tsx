"use client";

import React, { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { Contest, Submission, User as ContestUser } from "../types/contest";
import { Navbar } from "../components/Navbar";
import { OrganizerDashboard } from "../components/OrganizerDashboard";
import { ContestDetailView } from "../components/ContestDetailView";
import { OrganiserEntry } from "../components/OrganiserEntry";

export default function Home() {
  const { data: session, status } = useSession();
  const [contests, setContests] = useState<Contest[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [participants, setParticipants] = useState<ContestUser[]>([]);
  const [selectedContestId, setSelectedContestId] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<string>("leaderboard");
  const [isLoading, setIsLoading] = useState(false);

  // Fetch contests from Database on mount (Public & Organizer Access with background hydration)
  useEffect(() => {
    if (status !== "authenticated") return;
    let active = true;
    async function loadData() {
      try {
        const res = await fetch("/api/contests?_t=" + Date.now(), { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (active && Array.isArray(data)) {
            setContests(data);
          }
        }
      } catch (err) {
        console.error("Failed to load contests from DB:", err);
      }
    }
    loadData();
    return () => { active = false; };
  }, [status, session?.user?.email]);

  // Reusable function to fetch live contest submissions and participants
  const fetchContestDetails = React.useCallback(async (contestId?: string) => {
    const targetId = contestId || selectedContestId;
    if (!targetId) return;
    try {
      const ts = Date.now();
      const [subRes, partRes] = await Promise.all([
        fetch(`/api/submissions?contestId=${targetId}&_t=${ts}`, {
          cache: "no-store",
          headers: { Pragma: "no-cache", "Cache-Control": "no-cache" },
        }),
        fetch(`/api/participants?contestId=${targetId}&_t=${ts}`, {
          cache: "no-store",
          headers: { Pragma: "no-cache", "Cache-Control": "no-cache" },
        }),
      ]);
      if (subRes.ok) {
        const subData = await subRes.json();
        setSubmissions(subData);
      }
      if (partRes.ok) {
        const partData = await partRes.json();
        setParticipants(partData);
      }
    } catch (err) {
      console.error("Failed to load contest details from DB:", err);
    }
  }, [selectedContestId]);

  const handleRegisterParticipant = async (name: string, email?: string) => {
    if (!selectedContestId) return;
    try {
      const res = await fetch("/api/participants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contestId: selectedContestId, name, email }),
      });
      if (res.ok) {
        await fetchContestDetails(selectedContestId);
      }
    } catch (err) {
      console.error("Error registering participant:", err);
    }
  };

  // Fetch submissions and participants periodically (auto-refresh every 3s)
  useEffect(() => {
    if (!selectedContestId) return;
    fetchContestDetails(selectedContestId);

    const interval = setInterval(() => {
      fetchContestDetails(selectedContestId);
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedContestId, fetchContestDetails]);

  const activeContest = contests.find((c) => c.id === selectedContestId);

  const handleSelectContest = (contestId: string, defaultTab: string = "leaderboard") => {
    setSelectedContestId(contestId);
    setActiveSubTab(defaultTab);
    if (contestId !== "c-1") {
      setSubmissions((prev) => prev.filter((s) => s.contestId === contestId));
      setParticipants((prev) => prev.filter((p) => p.contestId === contestId));
    }
  };

  const handleCreateContest = async (newContest: Contest) => {
    const res = await fetch("/api/contests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newContest),
    });
    const savedContest = await res.json().catch(() => null);
    if (!res.ok || !savedContest) throw new Error(savedContest?.error || "Failed to save contest. Please try again.");

    setSubmissions([]);
    setParticipants([]);
    setContests((prev) => [savedContest, ...prev]);
    setSelectedContestId(savedContest.id);
    setActiveSubTab("leaderboard");
  };

  const handleDeleteContest = async (contestId: string) => {
    try {
      setContests((prev) => prev.filter((c) => c.id !== contestId));
      if (selectedContestId === contestId) {
        setSelectedContestId(null);
      }

      const res = await fetch(`/api/contests?id=${contestId}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        console.error("Failed to delete contest on server");
      }
    } catch (err) {
      console.error("Error deleting contest:", err);
    }
  };

  const handleSimulateSubmission = async (newSub: Submission) => {
    try {
      const res = await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSub),
      });

      if (res.ok) {
        const savedSub = await res.json();
        setSubmissions((prev) => [...prev, savedSub]);
      } else {
        setSubmissions((prev) => [...prev, newSub]);
      }
    } catch (err) {
      console.error("Error saving submission:", err);
      setSubmissions((prev) => [...prev, newSub]);
    }
  };

  if (status === "unauthenticated") return <OrganiserEntry />;

  if (status === "loading") {
    return <main className="portal-loading" role="status">Opening organiser portal…</main>;
  }

  const handleUpdateContest = (updatedContest: Contest) => {
    setContests((prev) =>
      prev.map((c) => (c.id === updatedContest.id ? updatedContest : c))
    );
  };

  // PAGE 2: Authenticated State - Organizer Dashboard with Created Contests
  return (
    <div className="organiser-portal min-h-screen">
      {/* Top Header Navbar */}
      <Navbar
        activeContestTitle={activeContest?.title}
        onGoHome={() => setSelectedContestId(null)}
      />

      {/* Main View Container */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-24 space-y-4">
            <div className="relative">
              <div className="h-10 w-10 rounded-full border-2 border-indigo-500/20" />
              <div className="absolute inset-0 h-10 w-10 animate-spin rounded-full border-2 border-transparent border-t-indigo-500" />
            </div>
            <p className="text-xs text-zinc-500">Fetching contests created by {session?.user?.email}...</p>
          </div>
        ) : !activeContest ? (
          <OrganizerDashboard
            contests={contests}
            currentRole="ORGANIZER"
            onSelectContest={handleSelectContest}
            onCreateContest={handleCreateContest}
            onUpdateContest={handleUpdateContest}
            onDeleteContest={handleDeleteContest}
          />
        ) : (
          <ContestDetailView
            contest={activeContest}
            submissions={submissions.filter((s) => s.contestId === activeContest.id)}
            participants={participants}
            currentRole="ORGANIZER"
            initialTab={activeSubTab}
            onBackToDashboard={() => setSelectedContestId(null)}
            onProblemsSaved={(problems) => {
              setContests((previous) => previous.map((contest) => {
                if (contest.id !== activeContest.id) return contest;
                const byId = new Map(contest.problems.map((problem) => [problem.id, problem]));
                for (const problem of problems) byId.set(problem.id, problem);
                return { ...contest, problems: [...byId.values()].sort((a, b) => a.code.localeCompare(b.code)) };
              }));
            }}
            onDeleteContest={handleDeleteContest}
            onRefreshSubmissions={() => fetchContestDetails(activeContest.id)}
            onSimulateSubmission={handleSimulateSubmission}
            onRegisterParticipant={handleRegisterParticipant}
          />
        )}
      </main>
    </div>
  );
}

