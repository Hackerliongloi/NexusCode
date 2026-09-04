"use client";

import React, { useState } from "react";
import { Contest, Problem, TestCase, Role, getContestStatus } from "../types/contest";
import { Plus, Users, Code, Trophy, ArrowRight, Play, Calendar, Shield, Sparkles, CheckCircle2, Clock, Trash2, FileText, Check, AlertCircle, LogIn, Lock, RefreshCw, Edit3, Search, Filter, X } from "lucide-react";
import { useSession, signIn } from "next-auth/react";
import { DeleteContestModal } from "./DeleteContestModal";

interface OrganizerDashboardProps {
  contests: Contest[];
  currentRole: Role;
  onSelectContest: (contestId: string, defaultTab?: string) => void;
  onCreateContest: (newContest: Contest) => void;
  onUpdateContest?: (updatedContest: Contest) => void;
  onDeleteContest?: (contestId: string) => void;
}

interface DraftTestCase {
  id: string;
  input: string;
  expectedOutput: string;
  explanation?: string;
  isHidden: boolean;
}

interface DraftProblem {
  id: string;
  code: string;
  title: string;
  score: number;
  timeLimit: string;
  memoryLimit: string;
  description: string;
  testCases: DraftTestCase[];
}

export const OrganizerDashboard: React.FC<OrganizerDashboardProps> = ({
  contests,
  currentRole,
  onSelectContest,
  onCreateContest,
  onUpdateContest,
  onDeleteContest,
}) => {
  const { data: session } = useSession();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [deletingContestTarget, setDeletingContestTarget] = useState<Contest | null>(null);
  const [activeStep, setActiveStep] = useState<1 | 2>(1);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "LIVE" | "UPCOMING" | "ENDED">("ALL");

  // Edit Contest State
  const [editingContest, setEditingContest] = useState<Contest | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editStartTimeStr, setEditStartTimeStr] = useState("");
  const [editEndTimeStr, setEditEndTimeStr] = useState("");
  const [editDurationMinutes, setEditDurationMinutes] = useState<number>(120);
  const [editProblemsDraft, setEditProblemsDraft] = useState<DraftProblem[]>([]);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Quick Duration Edit Modal State
  const [editingDurationContest, setEditingDurationContest] = useState<Contest | null>(null);
  const [quickDurationMins, setQuickDurationMins] = useState<number>(120);
  const [isSavingQuickDuration, setIsSavingQuickDuration] = useState(false);

  // Quick Timings Edit Modal State
  const [editingTimingsContest, setEditingTimingsContest] = useState<Contest | null>(null);
  const [quickStartTimeStr, setQuickStartTimeStr] = useState("");
  const [quickEndTimeStr, setQuickEndTimeStr] = useState("");
  const [isSavingQuickTimings, setIsSavingQuickTimings] = useState(false);

  const formatDurationMinutes = (totalMins: number) => {
    if (totalMins <= 0) return "0 mins";
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    if (hours > 0 && mins > 0) {
      return `${hours} hr ${mins} mins`;
    } else if (hours > 0) {
      return `${hours} ${hours === 1 ? "hour" : "hours"}`;
    } else {
      return `${mins} mins`;
    }
  };

  const handleSetEditDurationCustom = (hours: number, minutes: number) => {
    const totalMinutes = Math.max(1, hours * 60 + minutes);
    setEditDurationMinutes(totalMinutes);
  };

  const getEditWindowDuration = () => {
    const startMs = new Date(editStartTimeStr).getTime();
    const endMs = new Date(editEndTimeStr).getTime();
    if (isNaN(startMs) || isNaN(endMs) || endMs <= startMs) {
      return { text: "Invalid time window", diffMinutes: 0, hours: 0, mins: 0 };
    }
    const diffMinutes = Math.round((endMs - startMs) / (1000 * 60));
    const hours = Math.floor(diffMinutes / 60);
    const mins = diffMinutes % 60;
    let text = "";
    if (hours >= 24) {
      const days = (diffMinutes / (24 * 60)).toFixed(1);
      text = `${days} Days (${hours} hrs)`;
    } else if (hours > 0 && mins > 0) {
      text = `${hours} hr ${mins} mins`;
    } else if (hours > 0) {
      text = `${hours} ${hours === 1 ? "hour" : "hours"}`;
    } else {
      text = `${mins} mins`;
    }
    return { text, diffMinutes, hours, mins };
  };

  const handleSaveQuickDuration = async () => {
    if (!editingDurationContest) return;
    const currentStatus = getContestStatus(editingDurationContest.startTime, editingDurationContest.endTime, editingDurationContest.status);
    if (currentStatus !== "UPCOMING") {
      alert("Duration editing is locked once a contest is LIVE or ENDED.");
      setEditingDurationContest(null);
      return;
    }
    setIsSavingQuickDuration(true);
    try {
      const durFormatted = formatDurationMinutes(quickDurationMins);
      const updatedPayload = {
        id: editingDurationContest.id,
        title: editingDurationContest.title,
        startTime: editingDurationContest.startTime,
        endTime: editingDurationContest.endTime,
        durationMinutes: quickDurationMins,
        durationFormatted: durFormatted,
        problems: editingDurationContest.problems,
      };

      const res = await fetch("/api/contests", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedPayload),
      });

      let savedContest;
      if (res.ok) {
        savedContest = await res.json();
      } else {
        savedContest = {
          ...editingDurationContest,
          durationMinutes: quickDurationMins,
          durationFormatted: durFormatted,
        };
      }

      if (onUpdateContest && savedContest) {
        onUpdateContest(savedContest);
      }
      setEditingDurationContest(null);
    } catch (err) {
      console.error("Error saving contest duration edit:", err);
      const durFormatted = formatDurationMinutes(quickDurationMins);
      if (onUpdateContest) {
        onUpdateContest({
          ...editingDurationContest,
          durationMinutes: quickDurationMins,
          durationFormatted: durFormatted,
        });
      }
      setEditingDurationContest(null);
    } finally {
      setIsSavingQuickDuration(false);
    }
  };

  const handleSaveQuickTimings = async () => {
    if (!editingTimingsContest) return;
    const currentStatus = getContestStatus(editingTimingsContest.startTime, editingTimingsContest.endTime, editingTimingsContest.status);
    if (currentStatus !== "UPCOMING") {
      alert("Timings editing is locked once a contest is LIVE or ENDED.");
      setEditingTimingsContest(null);
      return;
    }
    const startMs = new Date(quickStartTimeStr).getTime();
    const endMs = new Date(quickEndTimeStr).getTime();
    if (isNaN(startMs) || isNaN(endMs)) {
      alert("Please enter a valid start and end date/time.");
      return;
    }
    if (startMs < Date.now() - 60000) {
      alert("Contest start time cannot be set in the past. Please select a valid current or future date and time.");
      return;
    }
    if (endMs <= startMs) {
      alert("End time must be strictly after the start time.");
      return;
    }

    setIsSavingQuickTimings(true);
    try {
      const updatedPayload = {
        id: editingTimingsContest.id,
        title: editingTimingsContest.title,
        startTime: new Date(startMs).toISOString(),
        endTime: new Date(endMs).toISOString(),
        durationMinutes: editingTimingsContest.durationMinutes,
        durationFormatted: editingTimingsContest.durationFormatted,
        problems: editingTimingsContest.problems,
      };

      const res = await fetch("/api/contests", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedPayload),
      });

      let savedContest;
      if (res.ok) {
        savedContest = await res.json();
      } else {
        savedContest = {
          ...editingTimingsContest,
          startTime: new Date(startMs).toISOString(),
          endTime: new Date(endMs).toISOString(),
        };
      }

      if (onUpdateContest && savedContest) {
        onUpdateContest(savedContest);
      }
      setEditingTimingsContest(null);
    } catch (err) {
      console.error("Error saving contest timings edit:", err);
      if (onUpdateContest) {
        onUpdateContest({
          ...editingTimingsContest,
          startTime: new Date(startMs).toISOString(),
          endTime: new Date(endMs).toISOString(),
        });
      }
      setEditingTimingsContest(null);
    } finally {
      setIsSavingQuickTimings(false);
    }
  };

  const handleAddEditProblem = () => {
    const nextCodeLetter = String.fromCharCode(65 + editProblemsDraft.length);
    const newProb: DraftProblem = {
      id: "p-edit-" + Date.now(),
      code: nextCodeLetter,
      title: `Problem ${nextCodeLetter} Challenge`,
      score: 100 + editProblemsDraft.length * 50,
      timeLimit: "1.0s",
      memoryLimit: "256MB",
      description: `Description for Problem ${nextCodeLetter}...`,
      testCases: [
        { id: "tc-" + Date.now(), input: "Sample input data...", expectedOutput: "Sample expected output...", isHidden: false }
      ]
    };
    setEditProblemsDraft([...editProblemsDraft, newProb]);
  };

  const handleRemoveEditProblem = (index: number) => {
    if (editProblemsDraft.length <= 1) return;
    const updated = editProblemsDraft.filter((_, i) => i !== index);
    const reindexed = updated.map((p, i) => ({
      ...p,
      code: String.fromCharCode(65 + i)
    }));
    setEditProblemsDraft(reindexed);
  };

  const handleAddEditTestCase = (problemIndex: number, isHidden: boolean) => {
    const updated = [...editProblemsDraft];
    updated[problemIndex].testCases.push({
      id: "tc-" + Date.now() + "-" + Math.random(),
      input: isHidden ? "Hidden edge case input..." : "Sample testcase input...",
      expectedOutput: isHidden ? "Hidden expected output..." : "Sample testcase output...",
      isHidden
    });
    setEditProblemsDraft(updated);
  };

  const handleRemoveEditTestCase = (problemIndex: number, tcIndex: number) => {
    const updated = [...editProblemsDraft];
    updated[problemIndex].testCases = updated[problemIndex].testCases.filter((_, i) => i !== tcIndex);
    setEditProblemsDraft(updated);
  };

  const generateRandomContestCode = (): string => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let randomPart = "";
    for (let i = 0; i < 5; i++) {
      randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `SW-${randomPart}`;
  };

  const toLocalDatetimeString = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const handleCreateClick = () => {
    if (!session) {
      setShowAuthModal(true);
      return;
    }
    const now = new Date();
    setStartTimeStr(toLocalDatetimeString(now));
    setEndTimeStr(toLocalDatetimeString(new Date(now.getTime() + 2 * 3600 * 1000)));
    setScheduleMode("LIVE_NOW");
    setCode(generateRandomContestCode());
    setShowCreateModal(true);
    setActiveStep(1);
  };

  const handleSetDurationHours = (hours: number) => {
    const startMs = new Date(startTimeStr).getTime();
    if (isNaN(startMs)) return;
    const endMs = startMs + hours * 3600 * 1000;
    setEndTimeStr(toLocalDatetimeString(new Date(endMs)));
  };

  const handleSetDurationCustom = (hours: number, minutes: number) => {
    const totalMinutes = Math.max(1, hours * 60 + minutes);
    setCreateDurationMinutes(totalMinutes);
  };

  const getCalculatedDuration = () => {
    const hours = Math.floor(createDurationMinutes / 60);
    const mins = createDurationMinutes % 60;
    const text = formatDurationMinutes(createDurationMinutes);
    return { text, hours, mins, totalMinutes: createDurationMinutes };
  };

  const handleInsertStandardDescription = () => {
    const template =
      "Competitive coding sprint contest hosted by Software Wing CS Club featuring algorithmic & data structure challenges.";
    setDescription(template);
  };

  // Contest Basic Info & Time Availability State
  const nowForState = new Date();
  const nowIso = toLocalDatetimeString(nowForState);
  const twoHoursLaterIso = toLocalDatetimeString(new Date(nowForState.getTime() + 2 * 3600 * 1000));

  const [title, setTitle] = useState("");
  const [code, setCode] = useState("SW-NEW" + Math.floor(1000 + Math.random() * 9000));
  const [description, setDescription] = useState("");
  const [startTimeStr, setStartTimeStr] = useState<string>(nowIso);
  const [endTimeStr, setEndTimeStr] = useState<string>(twoHoursLaterIso);
  const [createDurationMinutes, setCreateDurationMinutes] = useState<number>(120);
  const [scheduleMode, setScheduleMode] = useState<"LIVE_NOW" | "SCHEDULED">("LIVE_NOW");

  // Problems & Test Cases Draft State
  const [problemsDraft, setProblemsDraft] = useState<DraftProblem[]>([
    {
      id: "p-draft-1",
      code: "A",
      title: "Array Sum & Target Check",
      score: 100,
      timeLimit: "1.0s",
      memoryLimit: "256MB",
      description: "Find if any pair in the given array sums to target K.",
      testCases: [
        { id: "tc-d1", input: "5 9\n2 7 11 15 3", expectedOutput: "YES", isHidden: false },
        { id: "tc-d2", input: "3 100\n1 2 3", expectedOutput: "NO", isHidden: true }
      ]
    },
    {
      id: "p-draft-2",
      code: "B",
      title: "Longest Unique Substring",
      score: 150,
      timeLimit: "1.0s",
      memoryLimit: "256MB",
      description: "Given a string S, return length of longest substring without repeating characters.",
      testCases: [
        { id: "tc-d3", input: "abcabcbb", expectedOutput: "3", isHidden: false }
      ]
    }
  ]);

  const handleAddProblem = () => {
    const nextCodeLetter = String.fromCharCode(65 + problemsDraft.length); // A, B, C, D...
    const newProb: DraftProblem = {
      id: "p-draft-" + Date.now(),
      code: nextCodeLetter,
      title: `Problem ${nextCodeLetter} Challenge`,
      score: 100 + problemsDraft.length * 50,
      timeLimit: "1.0s",
      memoryLimit: "256MB",
      description: `Description for Problem ${nextCodeLetter}...`,
      testCases: [
        { id: "tc-" + Date.now(), input: "Sample Input", expectedOutput: "Sample Output", isHidden: false }
      ]
    };
    setProblemsDraft([...problemsDraft, newProb]);
  };

  const handleRemoveProblem = (index: number) => {
    if (problemsDraft.length <= 1) return;
    const updated = problemsDraft.filter((_, i) => i !== index);
    const reindexed = updated.map((p, i) => ({
      ...p,
      code: String.fromCharCode(65 + i)
    }));
    setProblemsDraft(reindexed);
  };

  const handleUpdateProblem = (index: number, field: keyof DraftProblem, value: any) => {
    const updated = [...problemsDraft];
    updated[index] = { ...updated[index], [field]: value };
    setProblemsDraft(updated);
  };

  const handleAddTestCase = (problemIndex: number) => {
    const updated = [...problemsDraft];
    const newTC: DraftTestCase = {
      id: "tc-" + Date.now() + "-" + Math.random(),
      input: "Input data...",
      expectedOutput: "Expected output...",
      isHidden: false
    };
    updated[problemIndex].testCases.push(newTC);
    setProblemsDraft(updated);
  };

  const handleUpdateTestCase = (
    problemIndex: number,
    tcIndex: number,
    field: keyof DraftTestCase,
    value: any
  ) => {
    const updated = [...problemsDraft];
    updated[problemIndex].testCases[tcIndex] = {
      ...updated[problemIndex].testCases[tcIndex],
      [field]: value
    };
    setProblemsDraft(updated);
  };

  const handleRemoveTestCase = (problemIndex: number, tcIndex: number) => {
    const updated = [...problemsDraft];
    updated[problemIndex].testCases = updated[problemIndex].testCases.filter((_, i) => i !== tcIndex);
    setProblemsDraft(updated);
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleCreateContestSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e) e.preventDefault();

    if (!title || !title.trim()) {
      alert("Please enter a Contest Title in Step 1.");
      setActiveStep(1);
      return;
    }

    if (!problemsDraft || problemsDraft.length === 0) {
      alert("Please configure at least one problem for the contest.");
      setActiveStep(2);
      return;
    }

    for (let i = 0; i < problemsDraft.length; i++) {
      const p = problemsDraft[i];
      if (!p.title || !p.title.trim()) {
        alert(`Please enter a title for Problem ${p.code} in Step 2.`);
        setActiveStep(2);
        return;
      }
    }

    try {
      const startMs = new Date(startTimeStr).getTime();
      const nowMs = Date.now();

      if (isNaN(startMs)) {
        alert("Please enter a valid Start Date and Time.");
        setActiveStep(1);
        return;
      }

      if (startMs < nowMs - 60000) {
        alert("Contest start time cannot be set in the past. Please select a valid current or future date and time.");
        setActiveStep(1);
        return;
      }

      const endMs = startMs + createDurationMinutes * 60 * 1000;
      setIsSubmitting(true);

      const startIso = new Date(startMs).toISOString();
      const endIso = new Date(endMs).toISOString();

      let computedStatus: "LIVE" | "UPCOMING" | "ENDED" = "LIVE";
      if (scheduleMode === "SCHEDULED" && startMs > nowMs) {
        computedStatus = "UPCOMING";
      } else if (endMs < nowMs) {
        computedStatus = "ENDED";
      }

      const contestId = "c-" + Date.now();
      const finalProblems: Problem[] = problemsDraft.map((p) => ({
        id: p.id.startsWith("p-draft") ? "p-" + Math.random().toString(36).substr(2, 6) : p.id,
        contestId,
        code: p.code,
        title: p.title.trim(),
        score: Number(p.score) || 100,
        timeLimit: p.timeLimit || "1.0s",
        memoryLimit: p.memoryLimit || "256MB",
        description: p.description || "",
        testCases: (p.testCases || []).map((tc) => ({
          id: tc.id.startsWith("tc-") ? "tc-" + Math.random().toString(36).substr(2, 6) : tc.id,
          input: tc.input || "",
          expectedOutput: tc.expectedOutput || "",
          explanation: tc.explanation || undefined,
          isHidden: Boolean(tc.isHidden)
        }))
      }));

      const durFormatted = formatDurationMinutes(createDurationMinutes);
      const newContest: Contest = {
        id: contestId,
        title: title.trim(),
        code: code || generateRandomContestCode(),
        status: computedStatus,
        startTime: startIso,
        endTime: endIso,
        durationMinutes: createDurationMinutes,
        durationFormatted: durFormatted,
        totalParticipants: 0,
        description: description.trim() || "Software Wing competitive coding sprint contest.",
        problems: finalProblems
      };

      await onCreateContest(newContest);

      setShowCreateModal(false);
      setActiveStep(1);
      setTitle("");
      setDescription("");
    } catch (err) {
      console.error("Failed to save contest:", err);
      alert("Failed to save contest. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-gradient-to-br from-zinc-950 via-zinc-900 to-indigo-950/30 p-6 sm:p-8 shadow-xl noise-overlay">
        <div className="absolute right-0 top-0 -mr-16 -mt-16 h-64 w-64 rounded-full bg-indigo-500/8 blur-3xl pointer-events-none" />
        <div className="absolute left-0 bottom-0 -ml-20 -mb-20 h-48 w-48 rounded-full bg-purple-500/5 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-400 mb-3">
              <Shield className="h-3.5 w-3.5" />
              Nexus Code Organiser Hub
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Organizer Dashboard
            </h1>
            <p className="mt-2 text-sm text-zinc-400 max-w-2xl leading-relaxed">
              Create contests, configure problems & test cases, generate join codes, monitor live participants, and track real-time rankings.
            </p>
          </div>

          <button
            onClick={handleCreateClick}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 transition-all duration-200 hover:bg-indigo-500 hover:shadow-indigo-600/30 hover:-translate-y-0.5 active:scale-95 focus-ring"
          >
            <Plus className="h-4 w-4" />
            Create New Contest
          </button>
        </div>
      </div>

      {/* Organizer Flow Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 flex items-center gap-3 card-hover-glow">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 font-bold border border-amber-500/20">
            1
          </div>
          <div>
            <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">Add Contest & Problems</h4>
            <p className="text-xs text-zinc-500">Configure questions & test cases</p>
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 flex items-center gap-3 card-hover-glow">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/10 text-indigo-400 font-bold border border-indigo-500/20">
            2
          </div>
          <div>
            <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">Share Contest Code</h4>
            <p className="text-xs text-zinc-500">Unique code like SW-7K29X</p>
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 flex items-center gap-3 card-hover-glow">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-400 font-bold border border-rose-500/20">
            3
          </div>
          <div>
            <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">Monitor Submissions</h4>
            <p className="text-xs text-zinc-500">Live submission stream & statistics</p>
          </div>
        </div>
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/50 p-4 flex items-center gap-3 card-hover-glow">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/20">
            4
          </div>
          <div>
            <h4 className="text-xs font-bold text-zinc-200 uppercase tracking-wider">🔥 Live Leaderboard</h4>
            <p className="text-xs text-zinc-500">Auto-calculated rankings & insights</p>
          </div>
        </div>
      </div>

      {/* Contests List & Search Bar */}
      {(() => {
        const userEmail = session?.user?.email;
        const myContests = userEmail
          ? contests.filter((c) => c.creatorEmail === userEmail || !c.creatorEmail)
          : contests;

        // Compute contest counts per status category
        const liveCount = myContests.filter((c) => getContestStatus(c.startTime, c.endTime, c.status) === "LIVE").length;
        const upcomingCount = myContests.filter((c) => getContestStatus(c.startTime, c.endTime, c.status) === "UPCOMING").length;
        const endedCount = myContests.filter((c) => getContestStatus(c.startTime, c.endTime, c.status) === "ENDED").length;

        // Filter contests based on search query and status pill filter
        const displayedContests = myContests.filter((contest) => {
          const effectiveStatus = getContestStatus(contest.startTime, contest.endTime, contest.status);
          
          if (statusFilter !== "ALL" && effectiveStatus !== statusFilter) {
            return false;
          }

          if (!searchQuery.trim()) return true;

          const q = searchQuery.toLowerCase().trim();
          const matchTitle = contest.title.toLowerCase().includes(q);
          const matchCode = contest.code.toLowerCase().includes(q);
          const matchDesc = (contest.description || "").toLowerCase().includes(q);
          const matchProblems = (contest.problems || []).some(
            (p) => (p.title || "").toLowerCase().includes(q) || p.code.toLowerCase().includes(q)
          );

          return matchTitle || matchCode || matchDesc || matchProblems;
        });

        return (
          <div className="space-y-5">
            {/* Header, Search Input Bar & Status Filter Pills */}
            <div className="space-y-4 border-b border-zinc-800 pb-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2 rounded-xl bg-indigo-600/20 border border-indigo-500/30 px-4 py-2 text-xs font-bold text-white">
                    <Trophy className="h-4 w-4 text-amber-400" />
                    <span>My Created Contests ({myContests.length})</span>
                  </div>
                </div>

                {/* Search Bar Input */}
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search contests by title, code (e.g. SW-7K29X), or problem..."
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 pl-10 pr-9 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none transition shadow-inner"
                  />
                  {searchQuery && (
                    <button
                      onClick={() => setSearchQuery("")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-0.5 rounded-full hover:bg-zinc-800"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Status Filter Tabs & Results Count */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => setStatusFilter("ALL")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                      statusFilter === "ALL"
                        ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/30"
                        : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    <span>All</span>
                    <span className="rounded-full bg-zinc-800/80 px-1.5 py-0.2 text-[10px]">{myContests.length}</span>
                  </button>

                  <button
                    onClick={() => setStatusFilter("LIVE")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                      statusFilter === "LIVE"
                        ? "bg-rose-600 text-white shadow-md shadow-rose-600/30"
                        : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-rose-400 animate-pulse" />
                    <span>Live</span>
                    <span className="rounded-full bg-zinc-800/80 px-1.5 py-0.2 text-[10px]">{liveCount}</span>
                  </button>

                  <button
                    onClick={() => setStatusFilter("UPCOMING")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                      statusFilter === "UPCOMING"
                        ? "bg-emerald-600 text-white shadow-md shadow-emerald-600/30"
                        : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-400" />
                    <span>Upcoming</span>
                    <span className="rounded-full bg-zinc-800/80 px-1.5 py-0.2 text-[10px]">{upcomingCount}</span>
                  </button>

                  <button
                    onClick={() => setStatusFilter("ENDED")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1.5 ${
                      statusFilter === "ENDED"
                        ? "bg-zinc-700 text-white shadow-md shadow-zinc-700/30"
                        : "bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-zinc-400" />
                    <span>Ended</span>
                    <span className="rounded-full bg-zinc-800/80 px-1.5 py-0.2 text-[10px]">{endedCount}</span>
                  </button>
                </div>

                <span className="text-xs font-medium text-zinc-400">
                  Showing <strong className="text-white">{displayedContests.length}</strong> of {myContests.length} Contests
                </span>
              </div>
            </div>

            {displayedContests.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-950/60 p-12 text-center space-y-4">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 shadow-inner">
                  {searchQuery || statusFilter !== "ALL" ? (
                    <Search className="h-8 w-8 text-indigo-400" />
                  ) : (
                    <Trophy className="h-8 w-8 text-indigo-400" />
                  )}
                </div>
                <div className="max-w-md mx-auto">
                  <h3 className="text-lg font-bold text-white">
                    {searchQuery || statusFilter !== "ALL"
                      ? "No Contests Match Your Search"
                      : "No Created Contests Yet"}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                    {searchQuery || statusFilter !== "ALL"
                      ? `No contests found matching search "${searchQuery}" ${statusFilter !== "ALL" ? `under filter "${statusFilter}"` : ""}. Try adjusting your search query or reset filters.`
                      : `You haven't created any contests under ${userEmail || "your account"} yet. Click below to publish your first coding contest!`}
                  </p>
                </div>

                {searchQuery || statusFilter !== "ALL" ? (
                  <button
                    onClick={() => {
                      setSearchQuery("");
                      setStatusFilter("ALL");
                    }}
                    className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-700 transition"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Reset Search Filters
                  </button>
                ) : (
                  <button
                    onClick={handleCreateClick}
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-5 py-2.5 text-xs font-bold text-white shadow-lg hover:from-indigo-600 hover:to-purple-700 transition"
                  >
                    <Plus className="h-4 w-4" />
                    Create Your First Contest
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {displayedContests.map((contest) => {
                  const effectiveStatus = getContestStatus(contest.startTime, contest.endTime, contest.status);
                  const isLive = effectiveStatus === "LIVE";
                  const isUpcoming = effectiveStatus === "UPCOMING";
                  const isEnded = effectiveStatus === "ENDED";

            return (
              <div
                key={contest.id}
                className="group relative flex flex-col justify-between rounded-2xl border border-zinc-800/80 bg-zinc-900/60 p-6 transition-all duration-300 hover:border-zinc-700 hover:bg-zinc-900/80 shadow-lg card-hover-glow"
              >
                <div>
                  {/* Status & Code Row */}
                  <div className="flex items-center justify-between mb-4">
                    {isLive ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs font-bold text-rose-400">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75"></span>
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500"></span>
                        </span>
                        🔴 LIVE
                      </span>
                    ) : isUpcoming ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-400">
                        🟢 UPCOMING
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-400">
                        ⚪ ENDED
                      </span>
                    )}

                    <div className="flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs font-mono font-medium text-zinc-300">
                      <Code className="h-3.5 w-3.5 text-indigo-400" />
                      Code: <span className="text-indigo-300 font-bold">{contest.code}</span>
                    </div>
                  </div>

                  <h3 className="text-xl font-bold text-white group-hover:text-indigo-400 transition">
                    {contest.title}
                  </h3>
                  <p className="mt-2 text-xs text-zinc-400 line-clamp-2 leading-relaxed">
                    {contest.description}
                  </p>

                  {/* Contest Info Grid */}
                  <div className="mt-5 space-y-3 border-t border-zinc-800/80 pt-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="flex items-center gap-2 text-xs text-zinc-300">
                        <Users className="h-4 w-4 text-indigo-400" />
                        <span>Participants: <strong className="text-white">{contest.totalParticipants}</strong></span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-zinc-300">
                        <Clock className="h-4 w-4 text-amber-400" />
                        <span className="truncate">
                          Duration: <strong className="text-amber-300">{contest.durationFormatted || "2 hours"}</strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-zinc-800/80 bg-zinc-950/80 px-3 py-2 text-[11px] font-mono text-zinc-400">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        <span>Opens: <strong className="text-emerald-300 font-semibold">{new Date(contest.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</strong></span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                        <span>Closes: <strong className="text-rose-300 font-semibold">{new Date(contest.endTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</strong></span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-xl border border-amber-500/20 bg-amber-500/10 px-3 py-2 text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-[11px] text-amber-300">
                        <Clock className="h-3.5 w-3.5 text-amber-400" />
                        Estimated Time Needed:
                      </span>
                      <strong className="font-mono text-amber-200 font-bold">{contest.durationFormatted || (contest.durationMinutes ? `${contest.durationMinutes} mins` : "2 hours")}</strong>
                    </div>
                  </div>
                </div>

                {/* Actions Row */}
                <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-zinc-800/80 pt-4">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {isUpcoming && (
                      <>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setQuickDurationMins(contest.durationMinutes || 120);
                            setEditingDurationContest(contest);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-amber-500/30 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-400 transition hover:bg-amber-500/20 hover:text-white"
                          title="Edit Contest Duration (Participant Timer)"
                        >
                          <Clock className="h-3.5 w-3.5 text-amber-400" />
                          Edit Duration
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setQuickStartTimeStr(toLocalDatetimeString(new Date(contest.startTime)));
                            setQuickEndTimeStr(toLocalDatetimeString(new Date(contest.endTime)));
                            setEditingTimingsContest(contest);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1.5 text-xs font-semibold text-emerald-400 transition hover:bg-emerald-500/20 hover:text-white"
                          title="Edit Contest Start & End Timings (Availability Window)"
                        >
                          <Calendar className="h-3.5 w-3.5 text-emerald-400" />
                          Edit Timings
                        </button>
                      </>
                    )}

                    {isUpcoming && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditTitle(contest.title);
                          setEditDescription(contest.description || "");
                          const startMs = new Date(contest.startTime).getTime();
                          const endMs = new Date(contest.endTime).getTime();
                          setEditStartTimeStr(toLocalDatetimeString(new Date(contest.startTime)));
                          setEditEndTimeStr(toLocalDatetimeString(new Date(contest.endTime)));

                          const windowDiff = Math.max(1, Math.round((endMs - startMs) / (1000 * 60)));
                          setEditDurationMinutes(contest.durationMinutes || windowDiff);

                          setEditProblemsDraft(
                            (contest.problems || []).map((p: any) => ({
                              id: p.id,
                              code: p.code,
                              title: p.title || p.name || `Problem ${p.code}`,
                              score: p.score || p.maxScore || 100,
                              timeLimit: typeof p.timeLimit === "number" ? `${p.timeLimit}s` : p.timeLimit || "1.0s",
                              memoryLimit: typeof p.memoryLimit === "number" ? `${p.memoryLimit}MB` : p.memoryLimit || "256MB",
                              description: p.description || "",
                              testCases: (p.testCases || []).map((tc: any) => ({
                                id: tc.id,
                                input: tc.input,
                                expectedOutput: tc.expectedOutput,
                                explanation: tc.explanation || undefined,
                                isHidden: Boolean(tc.isHidden),
                              })),
                            }))
                          );
                          setEditingContest(contest);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1.5 text-xs font-semibold text-cyan-400 transition hover:bg-cyan-600 hover:text-white"
                        title="Full Edit: Title, Description, Timings, Duration & Problems"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        Full Edit
                      </button>
                    )}

                    {onDeleteContest && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setDeletingContestTarget(contest);
                        }}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs font-semibold text-rose-400 transition hover:bg-rose-600 hover:text-white"
                        title="Delete Contest"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 ml-auto">
                    <button
                      onClick={() => onSelectContest(contest.id, "overview")}
                      className="rounded-xl border border-zinc-700 bg-zinc-800/70 px-4 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-700 hover:text-white"
                    >
                      Manage
                    </button>

                    <button
                      onClick={() => onSelectContest(contest.id, "leaderboard")}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-600/20 transition-all duration-200 hover:bg-indigo-500 hover:shadow-indigo-600/30 hover:-translate-y-0.5"
                    >
                      <Trophy className="h-3.5 w-3.5 text-amber-300" />
                      Leaderboard
                      <ArrowRight className="h-3.5 w-3.5 ml-0.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
})()}

      {/* Advanced Interactive Create Contest & Problems Wizard Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto animate-fadeIn">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 shadow-2xl space-y-6 animate-slideUp">
            {/* Header & Step Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-xl font-bold text-white flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-indigo-400" />
                  Create Contest with Problems & Test Cases
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Configure contest info, add problem specifications, and attach input/output testcases.
                </p>
              </div>

              <button
                onClick={() => setShowCreateModal(false)}
                className="self-start sm:self-auto rounded-lg bg-zinc-900 border border-zinc-800 px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            {/* Wizard Steps Navigation Bar */}
            <div className="flex items-center gap-3 border-b border-zinc-800/80 pb-3">
              <button
                type="button"
                onClick={() => setActiveStep(1)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeStep === 1
                    ? "bg-indigo-600 text-white shadow"
                    : "border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <span>Step 1: Contest Basic Info</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveStep(2)}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition ${
                  activeStep === 2
                    ? "bg-indigo-600 text-white shadow"
                    : "border border-zinc-800 bg-zinc-900/60 text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <span>Step 2: Add Problems & Testcases ({problemsDraft.length})</span>
              </button>
            </div>

            <form onSubmit={handleCreateContestSubmit} className="space-y-6">
              {/* Step 1: Contest Info */}
              {activeStep === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-300 mb-1">
                        Contest Title *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. Software Wing Grand Coding Sprint #5"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white focus:border-indigo-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-semibold text-zinc-300">
                          System Access Code (Auto)
                        </label>
                        <button
                          type="button"
                          onClick={() => setCode(generateRandomContestCode())}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 transition"
                          title="Generate new random code"
                        >
                          <RefreshCw className="h-3 w-3" />
                          Regenerate Code
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          type="text"
                          readOnly
                          value={code}
                          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm font-mono font-bold text-indigo-400 cursor-not-allowed select-all focus:outline-none"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-300 border border-indigo-500/30">
                          System Auto-Generated
                        </span>
                      </div>
                      <p className="text-[10px] text-zinc-500 mt-1">
                        Randomly generated by the system to prevent overlapping join codes across contests.
                      </p>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-xs font-semibold text-zinc-300">
                        Contest Description
                      </label>
                      <button
                        type="button"
                        onClick={handleInsertStandardDescription}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 transition"
                      >
                        <Sparkles className="h-3 w-3 text-indigo-400" />
                        Auto-fill Standard Description
                      </button>
                    </div>
                    <textarea
                      rows={3}
                      placeholder="Brief overview and details of the coding contest..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none leading-relaxed"
                    />
                  </div>

                  {/* Participation Time Window Settings */}
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="block text-xs font-bold text-white flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-amber-400" />
                        Contest Timing & Duration Window *
                      </label>

                      {/* Dynamic Calculated Duration Badge */}
                      {(() => {
                        const dur = getCalculatedDuration();
                        return (
                          <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300">
                            <span>⏱️ Contest Duration: {dur.text}</span>
                          </div>
                        );
                      })()}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setScheduleMode("LIVE_NOW");
                          const now = new Date();
                          setStartTimeStr(toLocalDatetimeString(now));
                          setEndTimeStr(toLocalDatetimeString(new Date(now.getTime() + 2 * 3600 * 1000)));
                        }}
                        className={`rounded-xl border p-3 text-left transition ${
                          scheduleMode === "LIVE_NOW"
                            ? "border-rose-500/50 bg-rose-500/10 text-white shadow-md shadow-rose-500/10"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 font-bold text-xs">
                            <span className="h-2 w-2 rounded-full bg-rose-500 animate-pulse"></span>
                            Launch Live Immediately
                          </div>
                          <span className="text-[10px] font-bold text-rose-400 bg-rose-500/20 px-2 py-0.5 rounded">
                            Default: 2 Hours
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1">Starts now and runs for 2 hours ahead.</p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setScheduleMode("SCHEDULED");
                          const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
                          tomorrow.setHours(10, 0, 0, 0);
                          setStartTimeStr(toLocalDatetimeString(tomorrow));
                          const tomorrowEnd = new Date(tomorrow.getTime() + 2 * 3600 * 1000);
                          setEndTimeStr(toLocalDatetimeString(tomorrowEnd));
                        }}
                        className={`rounded-xl border p-3 text-left transition ${
                          scheduleMode === "SCHEDULED"
                            ? "border-emerald-500/50 bg-emerald-500/10 text-white shadow-md shadow-emerald-500/10"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400"
                        }`}
                      >
                        <div className="flex items-center gap-2 font-bold text-xs text-emerald-400">
                          <Calendar className="h-3.5 w-3.5" />
                          Schedule Future Window
                        </div>
                        <p className="text-[11px] text-zinc-400 mt-1">Set date/time when contest opens.</p>
                      </button>
                    </div>

                    {/* Interactive Contest Duration Inputs (Hours & Minutes) */}
                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/80 p-3.5 space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                          <Clock className="h-3.5 w-3.5" />
                          Set Contest Duration (Hours & Minutes)
                        </label>
                        <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2.5 py-0.5 rounded-full">
                          Duration: {getCalculatedDuration().text}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
                        <div>
                          <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
                            Hours (hrs)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={72}
                            value={getCalculatedDuration().hours}
                            onChange={(e) => {
                              const h = Math.max(0, parseInt(e.target.value) || 0);
                              handleSetDurationCustom(h, getCalculatedDuration().mins);
                            }}
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white focus:border-indigo-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
                            Minutes (mins)
                          </label>
                          <select
                            value={getCalculatedDuration().mins}
                            onChange={(e) => {
                              const m = parseInt(e.target.value) || 0;
                              handleSetDurationCustom(getCalculatedDuration().hours, m);
                            }}
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white focus:border-indigo-500 focus:outline-none"
                          >
                            <option value={0}>00 mins</option>
                            <option value={15}>15 mins</option>
                            <option value={30}>30 mins</option>
                            <option value={45}>45 mins</option>
                          </select>
                        </div>

                        {/* Quick Presets Including 1hr 30m */}
                        <div className="col-span-2 space-y-1">
                          <span className="block text-[10px] font-semibold text-zinc-400">
                            Quick Duration Presets:
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { label: "30m", h: 0, m: 30 },
                              { label: "1h", h: 1, m: 0 },
                              { label: "1h 30m", h: 1, m: 30 },
                              { label: "2h", h: 2, m: 0 },
                              { label: "2h 30m", h: 2, m: 30 },
                              { label: "3h", h: 3, m: 0 },
                            ].map((preset) => {
                              const cur = getCalculatedDuration();
                              const isSel = cur.hours === preset.h && cur.mins === preset.m;
                              return (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() => handleSetDurationCustom(preset.h, preset.m)}
                                  className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                                    isSel
                                      ? "bg-indigo-600 text-white shadow"
                                      : "border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                                  }`}
                                >
                                  {preset.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                          Start Date & Time (Participation Opens) *
                        </label>
                        <input
                          type="datetime-local"
                          required
                          min={toLocalDatetimeString(new Date())}
                          value={startTimeStr}
                          onChange={(e) => {
                            const newStart = e.target.value;
                            setStartTimeStr(newStart);
                            const startMs = new Date(newStart).getTime();
                            if (!isNaN(startMs)) {
                              setEndTimeStr(toLocalDatetimeString(new Date(startMs + createDurationMinutes * 60 * 1000)));
                            }
                          }}
                          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs font-mono text-white focus:border-indigo-500 focus:outline-none"
                        />
                        <p className="text-[10px] text-zinc-500 mt-1">
                          Select current or future start time. Contests cannot be created in the past.
                        </p>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                          Contest Participation Closes (Auto-Calculated)
                        </label>
                        <div className="w-full rounded-xl border border-zinc-800/80 bg-zinc-950/80 px-3.5 py-2.5 flex items-center justify-between">
                          <span className="text-xs font-mono font-bold text-rose-400">
                            {(() => {
                              const startMs = new Date(startTimeStr).getTime();
                              if (isNaN(startMs)) return "Invalid Start Time";
                              const endObj = new Date(startMs + createDurationMinutes * 60 * 1000);
                              return endObj.toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                            })()}
                          </span>
                          <span className="text-[10px] font-bold text-zinc-400 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-full">
                            Start Time + {getCalculatedDuration().text}
                          </span>
                        </div>
                        <p className="text-[10px] text-zinc-500 mt-1">
                          Calculated automatically from Start Date/Time + Contest Duration.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={handleCreateContestSubmit}
                      className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-4 py-2.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/20 transition disabled:opacity-50"
                    >
                      <Check className="h-4 w-4 text-indigo-400" />
                      Save Contest Now
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveStep(2)}
                      className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 transition"
                    >
                      Next: Add Problems & Test Cases →
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Add Problems & Testcases */}
              {activeStep === 2 && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                      Problems List ({problemsDraft.length} Problems Configured)
                    </h4>

                    <button
                      type="button"
                      onClick={handleAddProblem}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-3 py-1.5 text-xs font-semibold text-indigo-400 hover:bg-indigo-500/20"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Another Problem (Problem {String.fromCharCode(65 + problemsDraft.length)})
                    </button>
                  </div>

                  {problemsDraft.map((prob, pIdx) => (
                    <div
                      key={prob.id}
                      className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4 shadow-md relative"
                    >
                      {/* Problem Header */}
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-400 font-extrabold text-sm border border-indigo-500/30">
                            {prob.code}
                          </span>
                          <span className="font-bold text-white text-sm">
                            Configure Problem {prob.code}
                          </span>
                        </div>

                        {problemsDraft.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveProblem(pIdx)}
                            className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 font-medium"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Remove Problem
                          </button>
                        )}
                      </div>

                      {/* Problem Fields Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                            Problem Title
                          </label>
                          <input
                            type="text"
                            required
                            value={prob.title}
                            onChange={(e) => handleUpdateProblem(pIdx, "title", e.target.value)}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                            Score Points
                          </label>
                          <input
                            type="number"
                            required
                            value={prob.score}
                            onChange={(e) => handleUpdateProblem(pIdx, "score", e.target.value)}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold text-indigo-400 focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                            Time Limit
                          </label>
                          <input
                            type="text"
                            value={prob.timeLimit}
                            onChange={(e) => handleUpdateProblem(pIdx, "timeLimit", e.target.value)}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                            Memory Limit
                          </label>
                          <input
                            type="text"
                            value={prob.memoryLimit}
                            onChange={(e) => handleUpdateProblem(pIdx, "memoryLimit", e.target.value)}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-400 mb-1">
                          Problem Description & Constraints
                        </label>
                        <textarea
                          rows={2}
                          value={prob.description}
                          onChange={(e) => handleUpdateProblem(pIdx, "description", e.target.value)}
                          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>

                      {/* Test Cases Sub-Section */}
                      <div className="border-t border-zinc-800/80 pt-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                            <Code className="h-3.5 w-3.5" />
                            Test Cases for Problem {prob.code} ({prob.testCases.length})
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                const updated = [...problemsDraft];
                                updated[pIdx].testCases.push({
                                  id: "tc-" + Date.now() + "-" + Math.random(),
                                  input: "Sample input data...",
                                  expectedOutput: "Sample expected output...",
                                  isHidden: false
                                });
                                setProblemsDraft(updated);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-400 font-semibold hover:bg-emerald-500/20"
                            >
                              <Plus className="h-3 w-3" />
                              + Sample Testcase (Public)
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                const updated = [...problemsDraft];
                                updated[pIdx].testCases.push({
                                  id: "tc-" + Date.now() + "-" + Math.random(),
                                  input: "Hidden edge case input...",
                                  expectedOutput: "Hidden expected output...",
                                  isHidden: true
                                });
                                setProblemsDraft(updated);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-400 font-semibold hover:bg-rose-500/20"
                            >
                              <Plus className="h-3 w-3" />
                              + Hidden Testcase (Judge Only)
                            </button>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {prob.testCases.map((tc, tcIdx) => (
                            <div
                              key={tc.id}
                              className={`rounded-xl border p-3.5 space-y-2.5 ${
                                tc.isHidden
                                  ? "border-rose-500/30 bg-rose-500/5"
                                  : "border-zinc-800 bg-zinc-950"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-bold text-white">
                                    Test Case #{tcIdx + 1}
                                  </span>

                                  {tc.isHidden ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-500/30 px-2 py-0.5 text-[10px] font-bold text-rose-400">
                                      🔒 Hidden Testcase (Judge Only)
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                                      👁️ Sample Testcase (Public)
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-3">
                                  {/* Explicit Toggle Pill */}
                                  <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateTestCase(pIdx, tcIdx, "isHidden", false)}
                                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                                        !tc.isHidden
                                          ? "bg-emerald-500 text-zinc-950"
                                          : "text-zinc-400 hover:text-zinc-200"
                                      }`}
                                    >
                                      Sample
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUpdateTestCase(pIdx, tcIdx, "isHidden", true)}
                                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                                        tc.isHidden
                                          ? "bg-rose-500 text-white"
                                          : "text-zinc-400 hover:text-zinc-200"
                                      }`}
                                    >
                                      Hidden
                                    </button>
                                  </div>

                                  {prob.testCases.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveTestCase(pIdx, tcIdx)}
                                      className="text-[11px] text-rose-400 hover:text-rose-300 font-medium"
                                    >
                                      Delete
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[10px] font-mono text-zinc-400 mb-0.5">Input</label>
                                  <textarea
                                    rows={2}
                                    value={tc.input}
                                    onChange={(e) => handleUpdateTestCase(pIdx, tcIdx, "input", e.target.value)}
                                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-mono text-emerald-400 focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-mono text-zinc-400 mb-0.5">Expected Output</label>
                                  <textarea
                                    rows={2}
                                    value={tc.expectedOutput}
                                    onChange={(e) => handleUpdateTestCase(pIdx, tcIdx, "expectedOutput", e.target.value)}
                                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-mono text-amber-400 focus:outline-none"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-sans font-medium text-zinc-400 mb-0.5">
                                  Explanation (LeetCode Style - Optional)
                                </label>
                                <input
                                  type="text"
                                  placeholder="e.g. Because nums[0] + nums[1] == 9, we return [0, 1]."
                                  value={tc.explanation || ""}
                                  onChange={(e) => handleUpdateTestCase(pIdx, tcIdx, "explanation", e.target.value)}
                                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 focus:outline-none"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}

                  <div className="flex items-center justify-between border-t border-zinc-800 pt-4">
                    <button
                      type="button"
                      onClick={() => setActiveStep(1)}
                      className="rounded-xl border border-zinc-800 px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white"
                    >
                      ← Back to Basic Info
                    </button>

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      onClick={handleCreateContestSubmit}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 px-6 py-2.5 text-xs font-bold text-white shadow-lg hover:from-indigo-600 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                          Saving Contest & Problems...
                        </>
                      ) : (
                        <>
                          <Check className="h-4 w-4 text-emerald-300" />
                          Save Contest, Problems & Test Cases
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </form>
          </div>
        </div>
      )}
      {/* Edit Contest Modal with Comprehensive Problem & Testcase Feasibility */}
      {editingContest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn overflow-y-auto">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8 shadow-2xl space-y-6 animate-slideUp">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div className="flex items-center gap-2">
                <Edit3 className="h-5 w-5 text-cyan-400" />
                <div>
                  <h3 className="text-lg font-bold text-white">Edit Contest Details, Problems & Testcases</h3>
                  <p className="text-xs text-zinc-400">Modify contest timing, add/remove problems, and update judge testcases.</p>
                </div>
              </div>
              <button
                onClick={() => setEditingContest(null)}
                className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs text-zinc-400 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();

                if (!editTitle || !editTitle.trim()) {
                  alert("Please enter a valid Contest Title.");
                  return;
                }

                const startMs = new Date(editStartTimeStr).getTime();
                const endMs = new Date(editEndTimeStr).getTime();
                const nowMs = Date.now();

                if (isNaN(startMs) || isNaN(endMs)) {
                  alert("Please enter a valid start and end date/time.");
                  return;
                }

                // Edge Case Validation: Cannot set start time in the past for an upcoming contest
                if (startMs < nowMs - 60000) {
                  alert("Start time cannot be set in the past for an upcoming contest. Please select a future date and time.");
                  return;
                }

                // Edge Case Validation: End time must be after start time
                if (endMs <= startMs) {
                  alert("End time must be after the start time.");
                  return;
                }

                if (!editProblemsDraft || editProblemsDraft.length === 0) {
                  alert("Please include at least one problem in the contest.");
                  return;
                }

                setIsSavingEdit(true);
                try {
                  const durFormatted = formatDurationMinutes(editDurationMinutes);
                  const updatedPayload = {
                    id: editingContest.id,
                    title: editTitle.trim(),
                    code: editingContest.code,
                    status: editingContest.status,
                    startTime: new Date(startMs).toISOString(),
                    endTime: new Date(endMs).toISOString(),
                    durationMinutes: editDurationMinutes,
                    durationFormatted: durFormatted,
                    description: editDescription,
                    problems: editProblemsDraft.map((p) => ({
                      code: p.code,
                      title: p.title.trim(),
                      score: p.score,
                      timeLimit: p.timeLimit,
                      memoryLimit: p.memoryLimit,
                      description: p.description,
                      testCases: p.testCases.map((tc) => ({
                        id: tc.id,
                        input: tc.input,
                        expectedOutput: tc.expectedOutput,
                        explanation: tc.explanation || undefined,
                        isHidden: Boolean(tc.isHidden),
                      })),
                    })),
                  };

                  const res = await fetch("/api/contests", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(updatedPayload),
                  });

                  let savedContest;
                  if (res.ok) {
                    savedContest = await res.json();
                  } else {
                    const errData = await res.json().catch(() => ({}));
                    if (errData.error) {
                      console.warn("API notice:", errData.error);
                    }
                    // Resilient optimistic update so user edits reflect immediately
                    savedContest = {
                      ...editingContest,
                      title: editTitle.trim(),
                      description: editDescription,
                      startTime: new Date(startMs).toISOString(),
                      endTime: new Date(endMs).toISOString(),
                      durationMinutes: editDurationMinutes,
                      durationFormatted: durFormatted,
                      problems: editProblemsDraft as any,
                    };
                  }

                  if (onUpdateContest && savedContest) {
                    onUpdateContest(savedContest);
                  }
                  setEditingContest(null);
                } catch (err) {
                  console.error("Error saving contest edit:", err);
                  if (onUpdateContest) {
                    const durFormatted = formatDurationMinutes(editDurationMinutes);
                    onUpdateContest({
                      ...editingContest,
                      title: editTitle.trim(),
                      description: editDescription,
                      startTime: new Date(startMs).toISOString(),
                      endTime: new Date(endMs).toISOString(),
                      durationMinutes: editDurationMinutes,
                      durationFormatted: durFormatted,
                      problems: editProblemsDraft as any,
                    });
                  }
                  setEditingContest(null);
                } finally {
                  setIsSavingEdit(false);
                }
              }}
              className="space-y-6 text-xs"
            >
              {/* Contest Basic Info */}
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-zinc-300 font-bold mb-1">Contest Title *</label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-sm text-white font-medium focus:border-cyan-500 focus:outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-zinc-300 font-bold mb-1">Contest Access Code</label>
                    <input
                      type="text"
                      readOnly
                      value={editingContest.code}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm font-mono font-bold text-indigo-400 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-zinc-300 font-bold mb-1">Description</label>
                  <textarea
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    rows={2}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2.5 text-xs text-white font-medium focus:border-cyan-500 focus:outline-none leading-relaxed"
                  />
                </div>

                {/* 1. Contest Availability Window Section */}
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800/80 pb-2.5">
                    <div>
                      <label className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                        <Calendar className="h-4 w-4 text-emerald-400" />
                        1. Contest Availability Window (Start & End Time) *
                      </label>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Defines the date & time period during which the contest is open and accessible to participants.
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-300 shrink-0">
                      <span>📅 Window: {getEditWindowDuration().text}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                        Start Time (Participation Opens)
                      </label>
                      <input
                        type="datetime-local"
                        value={editStartTimeStr}
                        onChange={(e) => setEditStartTimeStr(e.target.value)}
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-mono text-white font-medium focus:border-cyan-500 focus:outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                        End Time (Participation Closes)
                      </label>
                      <input
                        type="datetime-local"
                        min={editStartTimeStr}
                        value={editEndTimeStr}
                        onChange={(e) => setEditEndTimeStr(e.target.value)}
                        className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-xs font-mono text-white font-medium focus:border-cyan-500 focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  {/* Quick Window Presets */}
                  <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="text-zinc-400 font-semibold">Quick Window Presets:</span>
                    {[
                      { label: "2 Hours", hrs: 2 },
                      { label: "24 Hours (1 Day)", hrs: 24 },
                      { label: "3 Days", hrs: 72 },
                      { label: "7 Days (1 Week)", hrs: 168 },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        onClick={() => {
                          const startMs = new Date(editStartTimeStr).getTime() || Date.now();
                          const endMs = startMs + p.hrs * 3600 * 1000;
                          setEditEndTimeStr(toLocalDatetimeString(new Date(endMs)));
                        }}
                        className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1 text-xs text-zinc-300 hover:text-white hover:border-emerald-500/50 transition font-medium"
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* 2. Contest Duration (Participant Time Limit) Section */}
                <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-amber-500/20 pb-2.5">
                    <div>
                      <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                        <Clock className="h-4 w-4 text-amber-400" />
                        2. Contest Duration (Participant Time Limit) *
                      </label>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        The exact time given to each participant to complete the contest once started.
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/20 px-3 py-1 text-xs font-mono font-bold text-amber-200 shrink-0">
                      <span>⏱️ Contest Duration: {formatDurationMinutes(editDurationMinutes)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 items-center pt-1">
                    <div>
                      <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
                        Hours (hrs)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={72}
                        value={Math.floor(editDurationMinutes / 60)}
                        onChange={(e) => {
                          const h = Math.max(0, parseInt(e.target.value) || 0);
                          const m = editDurationMinutes % 60;
                          handleSetEditDurationCustom(h, m);
                        }}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-bold text-white focus:border-cyan-500 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-semibold text-zinc-400 mb-1">
                        Minutes (mins)
                      </label>
                      <select
                        value={editDurationMinutes % 60}
                        onChange={(e) => {
                          const m = parseInt(e.target.value) || 0;
                          const h = Math.floor(editDurationMinutes / 60);
                          handleSetEditDurationCustom(h, m);
                        }}
                        className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs font-bold text-white focus:border-cyan-500 focus:outline-none"
                      >
                        <option value={0}>00 mins</option>
                        <option value={15}>15 mins</option>
                        <option value={30}>30 mins</option>
                        <option value={45}>45 mins</option>
                      </select>
                    </div>

                    {/* Quick Duration Presets & Sync Button */}
                    <div className="col-span-2 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="block text-[10px] font-semibold text-zinc-400">
                          Quick Duration Presets:
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const win = getEditWindowDuration();
                            if (win.diffMinutes > 0) {
                              setEditDurationMinutes(win.diffMinutes);
                            }
                          }}
                          className="text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 transition underline underline-offset-2"
                          title="Set Contest Duration equal to Availability Window Duration"
                        >
                          Match Window ({getEditWindowDuration().text})
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { label: "30m", h: 0, m: 30 },
                          { label: "1h", h: 1, m: 0 },
                          { label: "1h 30m", h: 1, m: 30 },
                          { label: "2h", h: 2, m: 0 },
                          { label: "2h 30m", h: 2, m: 30 },
                          { label: "3h", h: 3, m: 0 },
                          { label: "4h", h: 4, m: 0 },
                        ].map((preset) => {
                          const isSel = Math.floor(editDurationMinutes / 60) === preset.h && (editDurationMinutes % 60) === preset.m;
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => handleSetEditDurationCustom(preset.h, preset.m)}
                              className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                                isSel
                                  ? "bg-amber-500 text-zinc-950 shadow"
                                  : "border border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-lg bg-zinc-950/80 border border-zinc-800 p-2.5 text-[11px] text-zinc-400 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-cyan-400 shrink-0" />
                    <span>
                      <strong className="text-zinc-200">Independent Settings:</strong> Contest Availability Window (start & end time) and Contest Duration (participant timer) are completely separate parameters.
                    </span>
                  </div>
                </div>
              </div>

              {/* Problems & Testcases Management Section */}
              <div className="border-t border-zinc-800 pt-5 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-white text-sm uppercase tracking-wider flex items-center gap-2">
                      <Code className="h-4 w-4 text-cyan-400" />
                      Edit Contest Problems ({editProblemsDraft.length})
                    </h4>
                    <p className="text-[11px] text-zinc-400">Add, edit, or delete problems and testcases for this contest.</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleAddEditProblem}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-xs font-semibold text-cyan-400 hover:bg-cyan-500/20 transition"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    + Add New Problem (Problem {String.fromCharCode(65 + editProblemsDraft.length)})
                  </button>
                </div>

                <div className="space-y-5">
                  {editProblemsDraft.map((p, pIdx) => (
                    <div key={p.id || pIdx} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4 shadow-md">
                      {/* Problem Header */}
                      <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-cyan-500/20 text-cyan-400 font-extrabold text-xs font-mono border border-cyan-500/30">
                            {p.code}
                          </span>
                          <span className="font-bold text-white text-xs">
                            Problem {p.code} Specifications
                          </span>
                        </div>

                        {editProblemsDraft.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveEditProblem(pIdx)}
                            className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 font-medium"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Delete Problem
                          </button>
                        )}
                      </div>

                      {/* Problem Main Form Fields */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Problem Title</label>
                          <input
                            type="text"
                            value={p.title}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditProblemsDraft((prev) =>
                                prev.map((item, i) => (i === pIdx ? { ...item, title: val } : item))
                              );
                            }}
                            placeholder="Title..."
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-cyan-500 focus:outline-none"
                            required
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Score Points</label>
                          <input
                            type="number"
                            value={p.score}
                            onChange={(e) => {
                              const val = Number(e.target.value);
                              setEditProblemsDraft((prev) =>
                                prev.map((item, i) => (i === pIdx ? { ...item, score: val } : item))
                              );
                            }}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs font-bold text-amber-400 focus:border-cyan-500 focus:outline-none"
                            required
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Time Limit</label>
                          <input
                            type="text"
                            value={p.timeLimit}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditProblemsDraft((prev) =>
                                prev.map((item, i) => (i === pIdx ? { ...item, timeLimit: val } : item))
                              );
                            }}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 focus:border-cyan-500 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Memory Limit</label>
                          <input
                            type="text"
                            value={p.memoryLimit}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditProblemsDraft((prev) =>
                                prev.map((item, i) => (i === pIdx ? { ...item, memoryLimit: val } : item))
                              );
                            }}
                            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-300 focus:border-cyan-500 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-semibold text-zinc-400 mb-1">Description & Constraints</label>
                        <textarea
                          value={p.description}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditProblemsDraft((prev) =>
                              prev.map((item, i) => (i === pIdx ? { ...item, description: val } : item))
                            );
                          }}
                          placeholder="Problem description..."
                          rows={2}
                          className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-2.5 text-xs text-zinc-300 focus:border-cyan-500 focus:outline-none"
                        />
                      </div>

                      {/* Nested Testcases Section for Problem */}
                      <div className="border-t border-zinc-800/80 pt-3 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                            <Code className="h-3.5 w-3.5" />
                            Test Cases for Problem {p.code} ({p.testCases.length})
                          </span>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleAddEditTestCase(pIdx, false)}
                              className="inline-flex items-center gap-1 text-[11px] rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-emerald-400 font-semibold hover:bg-emerald-500/20"
                            >
                              <Plus className="h-3 w-3" />
                              + Sample Testcase
                            </button>

                            <button
                              type="button"
                              onClick={() => handleAddEditTestCase(pIdx, true)}
                              className="inline-flex items-center gap-1 text-[11px] rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-rose-400 font-semibold hover:bg-rose-500/20"
                            >
                              <Plus className="h-3 w-3" />
                              + Hidden Testcase
                            </button>
                          </div>
                        </div>

                        <div className="space-y-3">
                          {p.testCases.map((tc, tcIdx) => (
                            <div
                              key={tc.id || tcIdx}
                              className={`rounded-xl border p-3.5 space-y-2.5 ${
                                tc.isHidden
                                  ? "border-rose-500/30 bg-rose-500/5"
                                  : "border-zinc-800 bg-zinc-950"
                              }`}
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] font-bold text-white">
                                    Test Case #{tcIdx + 1}
                                  </span>

                                  {tc.isHidden ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 border border-rose-500/30 px-2 py-0.5 text-[10px] font-bold text-rose-400">
                                      🔒 Hidden (Judge Only)
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-bold text-emerald-400">
                                      👁️ Sample (Public)
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-3">
                                  {/* Toggle Sample vs Hidden */}
                                  <div className="flex items-center rounded-lg border border-zinc-800 bg-zinc-900 p-0.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = [...editProblemsDraft];
                                        updated[pIdx].testCases[tcIdx].isHidden = false;
                                        setEditProblemsDraft(updated);
                                      }}
                                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                                        !tc.isHidden
                                          ? "bg-emerald-500 text-zinc-950"
                                          : "text-zinc-400 hover:text-zinc-200"
                                      }`}
                                    >
                                      Sample
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const updated = [...editProblemsDraft];
                                        updated[pIdx].testCases[tcIdx].isHidden = true;
                                        setEditProblemsDraft(updated);
                                      }}
                                      className={`px-2 py-0.5 text-[10px] font-bold rounded-md transition ${
                                        tc.isHidden
                                          ? "bg-rose-500 text-white"
                                          : "text-zinc-400 hover:text-zinc-200"
                                      }`}
                                    >
                                      Hidden
                                    </button>
                                  </div>

                                  {p.testCases.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveEditTestCase(pIdx, tcIdx)}
                                      className="text-[11px] text-rose-400 hover:text-rose-300 font-medium"
                                    >
                                      Delete
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                  <label className="block text-[10px] font-mono text-zinc-400 mb-0.5">Input</label>
                                  <textarea
                                    rows={2}
                                    value={tc.input}
                                    onChange={(e) => {
                                      const updated = [...editProblemsDraft];
                                      updated[pIdx].testCases[tcIdx].input = e.target.value;
                                      setEditProblemsDraft(updated);
                                    }}
                                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-mono text-emerald-400 focus:outline-none"
                                  />
                                </div>
                                <div>
                                  <label className="block text-[10px] font-mono text-zinc-400 mb-0.5">Expected Output</label>
                                  <textarea
                                    rows={2}
                                    value={tc.expectedOutput}
                                    onChange={(e) => {
                                      const updated = [...editProblemsDraft];
                                      updated[pIdx].testCases[tcIdx].expectedOutput = e.target.value;
                                      setEditProblemsDraft(updated);
                                    }}
                                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs font-mono text-amber-400 focus:outline-none"
                                  />
                                </div>
                              </div>

                              <div>
                                <label className="block text-[10px] font-sans font-medium text-zinc-400 mb-0.5">
                                  Explanation (Optional)
                                </label>
                                <input
                                  type="text"
                                  placeholder="Explanation text..."
                                  value={tc.explanation || ""}
                                  onChange={(e) => {
                                    const updated = [...editProblemsDraft];
                                    updated[pIdx].testCases[tcIdx].explanation = e.target.value;
                                    setEditProblemsDraft(updated);
                                  }}
                                  className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-300 focus:outline-none"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-zinc-800 pt-5">
                <button
                  type="button"
                  onClick={() => setEditingContest(null)}
                  className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSavingEdit}
                  className="rounded-xl bg-cyan-600 px-6 py-2.5 text-xs font-bold text-white hover:bg-cyan-500 disabled:opacity-50 shadow-lg shadow-cyan-600/30 transition flex items-center gap-2"
                >
                  {isSavingEdit ? (
                    <>
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                      Saving Changes...
                    </>
                  ) : (
                    "Save Contest, Problems & Testcases"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Edit Duration Modal */}
      {editingDurationContest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-5 animate-slideUp">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="h-5 w-5 text-amber-400" />
                Edit Contest Duration
              </h3>
              <button
                onClick={() => setEditingDurationContest(null)}
                className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            <div>
              <p className="text-xs text-zinc-300 font-semibold">{editingDurationContest.title}</p>
              <p className="text-[11px] text-zinc-400 mt-1">
                Update the participant time limit (timer) for this contest. This changes how long each user has to solve problems once they start.
              </p>
            </div>

            {/* Current Availability Window display */}
            <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/60 p-3 text-[11px] space-y-1">
              <span className="text-zinc-400 font-semibold block">Contest Availability Window (Schedule):</span>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between font-mono text-zinc-300 text-[10px] gap-1">
                <span>Opens: {new Date(editingDurationContest.startTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                <span>Closes: {new Date(editingDurationContest.endTime).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
              </div>
            </div>

            {/* Duration inputs & presets */}
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-amber-300">New Participant Duration:</label>
                <span className="text-xs font-mono font-bold text-amber-400 bg-amber-500/20 border border-amber-500/30 px-2.5 py-0.5 rounded-md">
                  ⏱️ {formatDurationMinutes(quickDurationMins)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 mb-1">Hours (hrs)</label>
                  <input
                    type="number"
                    min={0}
                    max={72}
                    value={Math.floor(quickDurationMins / 60)}
                    onChange={(e) => {
                      const h = Math.max(0, parseInt(e.target.value) || 0);
                      const m = quickDurationMins % 60;
                      setQuickDurationMins(Math.max(1, h * 60 + m));
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-white focus:border-amber-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-zinc-400 mb-1">Minutes (mins)</label>
                  <select
                    value={quickDurationMins % 60}
                    onChange={(e) => {
                      const m = parseInt(e.target.value) || 0;
                      const h = Math.floor(quickDurationMins / 60);
                      setQuickDurationMins(Math.max(1, h * 60 + m));
                    }}
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-bold text-white focus:border-amber-500 focus:outline-none"
                  >
                    <option value={0}>00 mins</option>
                    <option value={15}>15 mins</option>
                    <option value={30}>30 mins</option>
                    <option value={45}>45 mins</option>
                  </select>
                </div>
              </div>

              {/* Presets */}
              <div className="space-y-1 pt-1">
                <span className="block text-[10px] font-semibold text-zinc-400">Quick Duration Presets:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "30m", m: 30 },
                    { label: "1h", m: 60 },
                    { label: "1h 30m", m: 90 },
                    { label: "2h", m: 120 },
                    { label: "2h 30m", m: 150 },
                    { label: "3h", m: 180 },
                    { label: "4h", m: 240 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setQuickDurationMins(p.m)}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                        quickDurationMins === p.m
                          ? "bg-amber-500 text-zinc-950 shadow"
                          : "border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setEditingDurationContest(null)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingQuickDuration}
                onClick={handleSaveQuickDuration}
                className="rounded-xl bg-amber-500 px-5 py-2 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-50 shadow-lg shadow-amber-500/20 transition flex items-center gap-2"
              >
                {isSavingQuickDuration ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-zinc-950 border-t-transparent" />
                    Saving Duration...
                  </>
                ) : (
                  "Save Contest Duration"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Edit Timings Modal */}
      {editingTimingsContest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-5 animate-slideUp">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Calendar className="h-5 w-5 text-emerald-400" />
                Edit Contest Availability Timings
              </h3>
              <button
                onClick={() => setEditingTimingsContest(null)}
                className="rounded-lg bg-zinc-900 border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            <div>
              <p className="text-xs text-zinc-300 font-semibold">{editingTimingsContest.title}</p>
              <p className="text-[11px] text-zinc-400 mt-1">
                Update when the contest window opens and closes for participants.
              </p>
            </div>

            {/* Current Duration Display */}
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] flex items-center justify-between">
              <span className="text-zinc-300 font-semibold">Contest Participant Duration:</span>
              <strong className="font-mono text-amber-300 font-bold">⏱️ {editingTimingsContest.durationFormatted || `${editingTimingsContest.durationMinutes || 120} mins`}</strong>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">Start Time (Opens)</label>
                <input
                  type="datetime-local"
                  value={quickStartTimeStr}
                  onChange={(e) => setQuickStartTimeStr(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-zinc-300 mb-1">End Time (Closes)</label>
                <input
                  type="datetime-local"
                  min={quickStartTimeStr}
                  value={quickEndTimeStr}
                  onChange={(e) => setQuickEndTimeStr(e.target.value)}
                  className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-xs font-mono text-white focus:border-emerald-500 focus:outline-none"
                  required
                />
              </div>

              {/* Quick Window Presets */}
              <div className="space-y-1">
                <span className="block text-[10px] font-semibold text-zinc-400">Quick Availability Presets:</span>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: "2 Hours", hrs: 2 },
                    { label: "24 Hours (1 Day)", hrs: 24 },
                    { label: "3 Days", hrs: 72 },
                    { label: "7 Days (1 Week)", hrs: 168 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        const startMs = new Date(quickStartTimeStr).getTime() || Date.now();
                        const endMs = startMs + p.hrs * 3600 * 1000;
                        setQuickEndTimeStr(toLocalDatetimeString(new Date(endMs)));
                      }}
                      className="rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-xs text-zinc-300 hover:text-white hover:border-emerald-500/50 transition font-medium"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-zinc-800">
              <button
                type="button"
                onClick={() => setEditingTimingsContest(null)}
                className="rounded-xl border border-zinc-800 bg-zinc-900 px-4 py-2 text-xs font-semibold text-zinc-300 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSavingQuickTimings}
                onClick={handleSaveQuickTimings}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-500 disabled:opacity-50 shadow-lg shadow-emerald-600/20 transition flex items-center gap-2"
              >
                {isSavingQuickTimings ? (
                  <>
                    <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Saving Timings...
                  </>
                ) : (
                  "Save Contest Timings"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Auth Required Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-5 text-center animate-slideUp">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-rose-500 text-zinc-950 font-bold mx-auto shadow-lg shadow-amber-500/20">
              <Lock className="h-6 w-6" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-white">Account Required to Create Contest</h3>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                You must sign in with your Google account before creating or publishing contests on Nexus Code.
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-2.5">
              <button
                onClick={() => signIn("google", { callbackUrl: "/" })}
                className="flex w-full items-center justify-center gap-3 rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white shadow-lg hover:bg-indigo-500 transition"
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.29v3.15C3.26 21.3 7.31 24 12 24z"/>
                  <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.29C.47 8.21 0 10.05 0 12s.47 3.79 1.29 5.42l3.99-3.15z"/>
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.58l3.99 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>
                </svg>
                Sign in with Google to Continue
              </button>

              <button
                onClick={() => setShowAuthModal(false)}
                className="text-xs text-zinc-400 hover:text-white py-1"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dedicated Delete Contest Modal */}
      {deletingContestTarget && (
        <DeleteContestModal
          contest={deletingContestTarget}
          onClose={() => setDeletingContestTarget(null)}
          onConfirmDelete={(contestId) => {
            if (onDeleteContest) {
              onDeleteContest(contestId);
            }
          }}
        />
      )}
    </div>
  );
};
