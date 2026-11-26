export type Role = "ORGANIZER" | "PARTICIPANT";

export type ContestStatus = "LIVE" | "UPCOMING" | "ENDED";

export function getContestStatus(
  startTime: string | Date,
  endTime: string | Date,
  fallbackStatus?: ContestStatus
): ContestStatus {
  const startMs = new Date(startTime).getTime();
  const endMs = new Date(endTime).getTime();
  if (isNaN(startMs) || isNaN(endMs)) {
    return fallbackStatus || "LIVE";
  }
  const nowMs = Date.now();
  if (nowMs < startMs) return "UPCOMING";
  if (nowMs > endMs) return "ENDED";
  return "LIVE";
}

export type SubmissionStatus = 
  | "ACCEPTED" 
  | "WRONG_ANSWER" 
  | "COMPILATION_ERROR" 
  | "RUNTIME_ERROR" 
  | "TIME_LIMIT_EXCEEDED";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatarUrl?: string;
  contestId?: string;
}

export interface TestCase {
  id: string;
  input: string;
  expectedOutput: string;
  explanation?: string;
  isHidden?: boolean;
  points?: number;
}

export interface Problem {
  id: string;
  contestId: string;
  code: string; // e.g. "A", "B", "C", "D"
  title: string;
  score: number;
  timeLimit: string;
  memoryLimit: string;
  description?: string;
  testCases?: TestCase[];
}

export interface Submission {
  id: string;
  userId: string;
  userName: string;
  userEmail?: string;
  contestId: string;
  problemId: string;
  problemCode: string;
  status: SubmissionStatus;
  scoreAwarded: number;
  timestamp: number; // Unix timestamp in ms
  timeFormatted: string; // e.g. "10:14"
  language: string;
  execTimeMs?: number;
  sourceCode?: string;
}

export interface ProblemAttemptSummary {
  problemId: string;
  problemCode: string;
  status: "ACCEPTED" | "PARTIAL" | "WRONG_ANSWER" | "NOT_ATTEMPTED";
  attemptsCount: number;
  scoreAwarded: number;
  maxScore?: number;
  firstAcceptedTimeFormatted?: string;
  latestTimeFormatted?: string;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  userName: string;
  userEmail?: string;
  avatarUrl?: string;
  totalScore: number;
  solvedCount: number;
  totalAttempts: number;
  lastAcceptedTimestamp: number;
  problemSummaries: Record<string, ProblemAttemptSummary>; // key: problemCode ("A", "B", etc.)
}

export interface ProblemStat {
  problemId: string;
  problemCode: string;
  title: string;
  totalAttempts: number;
  solvedCount: number;
  successRate: number; // Percentage 0-100
}

export interface ContestStats {
  totalParticipants: number;
  totalSubmissions: number;
  acceptedCount: number;
  wrongAnswerCount: number;
  compilationErrorCount: number;
  runtimeErrorCount: number;
  timeLimitExceededCount: number;
  mostSolvedProblem: string;
  hardestProblem: string;
  problemStats: ProblemStat[];
}

export interface Contest {
  id: string;
  title: string;
  code: string; // e.g. "SW-7K29X"
  status: ContestStatus;
  startTime: string;
  endTime: string;
  durationMinutes?: number | null;
  durationFormatted?: string | null;
  totalParticipants: number;
  description: string;
  creatorEmail?: string | null;
  problems: Problem[];
}
