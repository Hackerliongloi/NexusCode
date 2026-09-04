"use client";

import React, { useState, useEffect } from "react";
import { useSession, signIn } from "next-auth/react";
import { Contest, Submission, User as ContestUser } from "../types/contest";
import { INITIAL_CONTESTS, INITIAL_SUBMISSIONS, INITIAL_USERS } from "../lib/scoringEngine";
import { Navbar } from "../components/Navbar";
import { OrganizerDashboard } from "../components/OrganizerDashboard";
import { ContestDetailView } from "../components/ContestDetailView";
import { NexusLogo } from "../components/NexusLogo";
import { Trophy, ShieldCheck, ArrowRight, Sparkles, CheckCircle2, Code, Users, Play } from "lucide-react";

export default function Home() {
  const { data: session, status } = useSession();
  const [contests, setContests] = useState<Contest[]>(INITIAL_CONTESTS);
  const [submissions, setSubmissions] = useState<Submission[]>(INITIAL_SUBMISSIONS);
  const [participants, setParticipants] = useState<ContestUser[]>(INITIAL_USERS);
  const [selectedContestId, setSelectedContestId] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<string>("leaderboard");
  const [isLoading, setIsLoading] = useState(false);

  // Fetch contests from Database on mount (Public & Organizer Access with background hydration)
  useEffect(() => {
    async function loadData() {
      try {
        const res = await fetch("/api/contests?_t=" + Date.now(), { cache: "no-store" });
        if (res.ok) {
          const data = await res.json();
          if (Array.isArray(data) && data.length > 0) {
            setContests(data);
          }
        }
      } catch (err) {
        console.error("Failed to load contests from DB:", err);
      }
    }
    loadData();
  }, []);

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
    setSubmissions([]);
    setParticipants([]);
    try {
      const res = await fetch("/api/contests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newContest),
      });

      if (res.ok) {
        const savedContest = await res.json();
        setContests((prev) => [savedContest, ...prev]);
        setSelectedContestId(savedContest.id);
        setActiveSubTab("leaderboard");
      } else {
        setContests((prev) => [newContest, ...prev]);
        setSelectedContestId(newContest.id);
        setActiveSubTab("leaderboard");
      }
    } catch (err) {
      console.error("Error creating contest:", err);
      setContests((prev) => [newContest, ...prev]);
      setSelectedContestId(newContest.id);
      setActiveSubTab("leaderboard");
    }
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

  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [joinError, setJoinError] = useState<string | null>(null);

  const handleJoinByCode = (codeToJoin?: string) => {
    const code = (codeToJoin || joinCodeInput).trim().toUpperCase();
    if (!code) return;
    const match = contests.find((c) => c.code.toUpperCase() === code);
    if (match) {
      setJoinError(null);
      setSelectedContestId(match.id);
      setActiveSubTab("leaderboard");
    } else {
      setJoinError(`No active contest found with code "${code}". Please check the access code.`);
    }
  };

  // PAGE 1: Unauthenticated State - Pure Google Sign-In Landing Screen
  if (status === "unauthenticated") {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col justify-between selection:bg-indigo-500/40 selection:text-white relative overflow-hidden font-sans">
        {/* Dynamic Background Glow FX */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[600px] w-[800px] rounded-full bg-gradient-to-b from-indigo-600/15 via-purple-600/10 to-transparent blur-[140px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 h-[400px] w-[400px] rounded-full bg-cyan-500/10 blur-[130px] pointer-events-none" />
        <div className="absolute top-1/3 left-0 h-[350px] w-[350px] rounded-full bg-rose-500/5 blur-[120px] pointer-events-none" />

        {/* Top Header Navbar */}
        <header className="w-full border-b border-zinc-800/60 glass px-6 py-4 sticky top-0 z-30">
          <div className="mx-auto max-w-7xl flex items-center justify-between">
            <NexusLogo size="sm" showSubtitle={true} subtitleText="Competitive Coding Platform" />

            <button
              onClick={() => signIn("google")}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4.5 py-2 text-xs font-bold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 hover:shadow-indigo-600/40 transition-all duration-200 focus-ring active:scale-95"
            >
              <svg className="h-3.5 w-3.5 fill-current" viewBox="0 0 24 24">
                <path d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                <path d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.29v3.15C3.26 21.3 7.31 24 12 24z"/>
                <path d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.29C.47 8.21 0 10.05 0 12s.47 3.79 1.29 5.42l3.99-3.15z"/>
                <path d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.58l3.99 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
              </svg>
              Sign In with Google
            </button>
          </div>
        </header>

        {/* Hero Container */}
        <main className="flex-1 max-w-7xl mx-auto p-6 relative z-10 my-6 w-full space-y-10 flex flex-col justify-center">
          <div className="space-y-16 py-6">
            {/* Hero Header & Google CTA Box */}
            <div className="max-w-4xl mx-auto text-center space-y-8">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-semibold text-indigo-300 backdrop-blur-md shadow-inner">
                <Sparkles className="h-4 w-4 text-amber-400 animate-pulse" />
                Nexus Code Competitive Coding Platform
              </div>

              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white leading-[1.15]">
                Host & Manage Coding Contests with{" "}
                <span className="bg-gradient-to-r from-amber-300 via-rose-400 to-indigo-400 bg-clip-text text-transparent">
                  Google Sign-In
                </span>
              </h1>

              <p className="text-base sm:text-lg text-zinc-400 max-w-2xl mx-auto leading-relaxed">
                The all-in-one platform for organizers to publish coding sprints, configure custom problems with test cases, and evaluate live participant submissions.
              </p>

              {/* Primary Google Sign Up Card */}
              <div className="max-w-md mx-auto rounded-3xl border border-zinc-800/80 bg-zinc-950/90 p-8 shadow-2xl backdrop-blur-2xl space-y-6 border-t-2 border-t-indigo-500/60 card-hover-glow relative">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-zinc-950 px-3.5 py-1 text-[11px] font-bold text-emerald-400 shadow-md">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                    Official Google OAuth 2.0
                  </span>
                </div>

                <div className="pt-2 text-center space-y-2">
                  <h3 className="text-xl font-extrabold text-white">Create Your Organizer Account</h3>
                  <p className="text-xs text-zinc-400">
                    Instantly get organizer rights to publish contests, edit testcases, and track live leaderboards.
                  </p>
                </div>

                {/* Main Google Sign Up Button */}
                <button
                  onClick={() => signIn("google")}
                  className="group relative flex w-full items-center justify-center gap-3.5 rounded-2xl bg-white px-6 py-4 text-sm font-bold text-zinc-950 transition-all duration-200 hover:bg-zinc-100 hover:shadow-xl hover:shadow-white/10 active:scale-[0.98]"
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.29v3.15C3.26 21.3 7.31 24 12 24z"/>
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.29C.47 8.21 0 10.05 0 12s.47 3.79 1.29 5.42l3.99-3.15z"/>
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.58l3.99 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                  </svg>
                  <span>Sign up with Google</span>
                  <ArrowRight className="h-4 w-4 text-zinc-600 group-hover:translate-x-1 transition-transform ml-auto" />
                </button>
              </div>
            </div>

            {/* Core Platform Capabilities Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 space-y-3 hover:border-indigo-500/50 transition">
                <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center border border-indigo-500/20">
                  <Trophy className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-white text-base">Live Scoreboard & Leaderboard</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Real-time ranking engine with tie-breaking, attempt penalties, and instant score updates.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 space-y-3 hover:border-indigo-500/50 transition">
                <div className="h-10 w-10 rounded-xl bg-rose-500/10 text-rose-400 flex items-center justify-center border border-rose-500/20">
                  <Code className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-white text-base">Problem & Testcase Manager</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  Add custom problems, define sample test cases for contestants, and hide edge cases for judge execution.
                </p>
              </div>

              <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6 space-y-3 hover:border-indigo-500/50 transition">
                <div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/20">
                  <Play className="h-5 w-5" />
                </div>
                <h3 className="font-bold text-white text-base">Interactive Web IDE</h3>
                <p className="text-xs text-zinc-400 leading-relaxed">
                  In-browser code editor supporting Python, C++, Java, and C with instant test execution & stdout verification.
                </p>
              </div>
            </div>
          </div>
        </main>

        {/* Footer */}
        <footer className="w-full border-t border-zinc-900/60 px-6 py-4 text-center text-xs text-zinc-500">
          Software Wing CS Club &copy; 2026. Secure Google OAuth Authentication.
        </footer>
      </div>
    );
  }

  // Loading state while checking session
  if (status === "loading") {
    return (
      <div className="min-h-screen bg-zinc-950 text-white flex flex-col items-center justify-center space-y-4 bg-grid-pattern">
        <div className="relative">
          <div className="h-12 w-12 rounded-full border-2 border-indigo-500/20" />
          <div className="absolute inset-0 h-12 w-12 animate-spin rounded-full border-2 border-transparent border-t-indigo-500" />
        </div>
        <div className="text-center space-y-1">
          <p className="text-sm font-semibold text-zinc-200">Authenticating session</p>
          <p className="text-xs text-zinc-500">Loading your organizer portal...</p>
        </div>
      </div>
    );
  }

  const handleUpdateContest = (updatedContest: Contest) => {
    setContests((prev) =>
      prev.map((c) => (c.id === updatedContest.id ? updatedContest : c))
    );
  };

  // PAGE 2: Authenticated State - Organizer Dashboard with Created Contests
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans selection:bg-indigo-500/40 selection:text-white">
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

