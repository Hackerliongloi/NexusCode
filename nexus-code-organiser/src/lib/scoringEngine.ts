import { Contest, Problem, Submission, LeaderboardEntry, ContestStats, User, ProblemAttemptSummary, ProblemStat, getContestStatus } from "../types/contest";

// Seed Users
export const INITIAL_USERS: User[] = [
  { id: "u-1", name: "Arun Kumar", email: "arun@softwarewing.org", role: "PARTICIPANT" },
  { id: "u-2", name: "Karthik Raja", email: "karthik@softwarewing.org", role: "PARTICIPANT" },
  { id: "u-3", name: "Priya Sharma", email: "priya@softwarewing.org", role: "PARTICIPANT" },
  { id: "u-4", name: "Rahul Verma", email: "rahul@softwarewing.org", role: "PARTICIPANT" },
  { id: "u-5", name: "Ananya Roy", email: "ananya@softwarewing.org", role: "PARTICIPANT" },
  { id: "u-6", name: "Rohan Gupta", email: "rohan@softwarewing.org", role: "PARTICIPANT" },
  { id: "u-7", name: "Dev Patel", email: "dev@softwarewing.org", role: "PARTICIPANT" },
  { id: "u-8", name: "Sneha Reddy", email: "sneha@softwarewing.org", role: "PARTICIPANT" },
  { id: "u-org", name: "Software Wing Lead", email: "lead@softwarewing.org", role: "ORGANIZER" }
];

const c1Start = "2026-08-26T00:00:00Z";
const c1End = "2026-08-27T23:59:59Z";

// Seed Contests
export const INITIAL_CONTESTS: Contest[] = [
  {
    id: "c-1",
    title: "Nexus Code Sprint #4",
    code: "SW-7K29X",
    status: getContestStatus(c1Start, c1End, "LIVE"),
    startTime: c1Start,
    endTime: c1End,
    totalParticipants: 87,
    description: "Bi-weekly competitive coding contest hosted by Nexus Code featuring algorithmic & data structure challenges.",
    problems: [
      {
        id: "p-a", contestId: "c-1", code: "A", title: "Array Equilibrium Index", score: 100, timeLimit: "1.0s", memoryLimit: "256MB",
        description: "Given an array of integers nums, return the equilibrium index. The equilibrium index is an index such that the sum of elements at lower indices is equal to the sum of elements at higher indices. If no such index exists, return -1.",
        testCases: [
          { id: "tc-a1", input: "nums = [-7, 1, 5, 2, -4, 3, 0]", expectedOutput: "3", explanation: "3 is an equilibrium index because: nums[0] + nums[1] + nums[2] = (-7) + 1 + 5 = -1, and nums[4] + nums[5] + nums[6] = (-4) + 3 + 0 = -1.", isHidden: false },
          { id: "tc-a2", input: "nums = [1, 2, 3]", expectedOutput: "-1", explanation: "There is no index that satisfies the equilibrium condition.", isHidden: false },
          { id: "tc-a3", input: "nums = [0, 0, 0, 0, 0]", expectedOutput: "0", isHidden: true }
        ]
      },
      {
        id: "p-b", contestId: "c-1", code: "B", title: "Valid Parentheses String", score: 150, timeLimit: "1.0s", memoryLimit: "256MB",
        description: "Given a string containing parentheses '(' and ')' and wildcards '*', determine if the string could be valid.",
        testCases: [
          { id: "tc-b1", input: "s = \"(*))\"", expectedOutput: "true", explanation: "The wildcard '*' can be treated as '(' to match with the second ')'.", isHidden: false },
          { id: "tc-b2", input: "s = \"(*)\"", expectedOutput: "true", explanation: "The wildcard '*' can be treated as an empty string.", isHidden: false },
          { id: "tc-b3", input: "s = \"(((**)\"", expectedOutput: "false", isHidden: true }
        ]
      },
      {
        id: "p-c", contestId: "c-1", code: "C", title: "Shortest Path Grid Stream", score: 200, timeLimit: "2.0s", memoryLimit: "512MB",
        description: "Find the shortest path in a dynamic grid with obstacle modifications stream.",
        testCases: [
          { id: "tc-c1", input: "grid = [[0,0,0],[1,1,0],[0,0,0]]", expectedOutput: "4", explanation: "The shortest path goes (0,0) -> (0,1) -> (0,2) -> (1,2) -> (2,2). Length is 4 steps.", isHidden: false }
        ]
      },
      {
        id: "p-d", contestId: "c-1", code: "D", title: "Subtree Frequency Queries", score: 250, timeLimit: "2.0s", memoryLimit: "512MB",
        description: "Process subtree frequency range queries on a weighted tree using Heavy-Light Decomposition.",
        testCases: [
          { id: "tc-d1", input: "edges = [[1,2],[1,3],[3,4],[3,5]], weights = [1,2,1,3]", expectedOutput: "2", explanation: "Frequency of value 1 in subtree rooted at 3 is 2.", isHidden: false }
        ]
      }
    ]
  },
  {
    id: "c-2",
    title: "Freshers Coding Challenge 2026",
    code: "SW-FRESH26",
    status: "UPCOMING",
    startTime: "2026-08-30T10:00:00Z",
    endTime: "2026-08-30T12:00:00Z",
    totalParticipants: 142,
    description: "Welcome challenge for incoming 1st year computer science students to showcase basic coding problem solving.",
    problems: [
      { id: "p2-a", contestId: "c-2", code: "A", title: "FizzBuzz Deluxe", score: 100, timeLimit: "1.0s", memoryLimit: "256MB" },
      { id: "p2-b", contestId: "c-2", code: "B", title: "Palindrome Number Check", score: 100, timeLimit: "1.0s", memoryLimit: "256MB" },
      { id: "p2-c", contestId: "c-2", code: "C", title: "Two Sum Target", score: 150, timeLimit: "1.0s", memoryLimit: "256MB" }
    ]
  },
  {
    id: "c-3",
    title: "Algorithm Master Cup #1",
    code: "SW-ALGOM1",
    status: "ENDED",
    startTime: "2026-08-10T14:00:00Z",
    endTime: "2026-08-10T17:00:00Z",
    totalParticipants: 115,
    description: "Advanced contest focusing on Graph Theory and Dynamic Programming.",
    problems: [
      { id: "p3-a", contestId: "c-3", code: "A", title: "Max Flow Network", score: 200, timeLimit: "2.0s", memoryLimit: "512MB" }
    ]
  }
];

// Base Seed Submissions for Contest 1 matching prompt specification
const BASE_TIME = new Date("2026-08-24T10:00:00Z").getTime();

export const INITIAL_SUBMISSIONS: Submission[] = [
  // Arun (Rank 1: Solved A, B, C, D -> 700 pts)
  { id: "s-101", userId: "u-1", userName: "Arun", userEmail: "arun@softwarewing.org", contestId: "c-1", problemId: "p-a", problemCode: "A", status: "ACCEPTED", scoreAwarded: 100, timestamp: BASE_TIME + 8 * 60 * 1000, timeFormatted: "10:08", language: "C++20", execTimeMs: 14 },
  { id: "s-102", userId: "u-1", userName: "Arun", userEmail: "arun@softwarewing.org", contestId: "c-1", problemId: "p-b", problemCode: "B", status: "ACCEPTED", scoreAwarded: 150, timestamp: BASE_TIME + 22 * 60 * 1000, timeFormatted: "10:22", language: "C++20", execTimeMs: 28 },
  { id: "s-103", userId: "u-1", userName: "Arun", userEmail: "arun@softwarewing.org", contestId: "c-1", problemId: "p-c", problemCode: "C", status: "ACCEPTED", scoreAwarded: 200, timestamp: BASE_TIME + 41 * 60 * 1000, timeFormatted: "10:41", language: "C++20", execTimeMs: 65 },
  { id: "s-104", userId: "u-1", userName: "Arun", userEmail: "arun@softwarewing.org", contestId: "c-1", problemId: "p-d", problemCode: "D", status: "ACCEPTED", scoreAwarded: 250, timestamp: BASE_TIME + 78 * 60 * 1000, timeFormatted: "11:18", language: "C++20", execTimeMs: 112 },

  // Karthik (Rank 2: Solved A, B, C (after 1 WA), D Not Attempted -> 450 pts)
  { id: "s-201", userId: "u-2", userName: "Karthik", userEmail: "karthik@softwarewing.org", contestId: "c-1", problemId: "p-a", problemCode: "A", status: "ACCEPTED", scoreAwarded: 100, timestamp: BASE_TIME + 14 * 60 * 1000, timeFormatted: "10:14", language: "Python 3.11", execTimeMs: 42 },
  { id: "s-202", userId: "u-2", userName: "Karthik", userEmail: "karthik@softwarewing.org", contestId: "c-1", problemId: "p-b", problemCode: "B", status: "ACCEPTED", scoreAwarded: 150, timestamp: BASE_TIME + 31 * 60 * 1000, timeFormatted: "10:31", language: "Python 3.11", execTimeMs: 58 },
  { id: "s-203", userId: "u-2", userName: "Karthik", userEmail: "karthik@softwarewing.org", contestId: "c-1", problemId: "p-c", problemCode: "C", status: "WRONG_ANSWER", scoreAwarded: 0, timestamp: BASE_TIME + 42 * 60 * 1000, timeFormatted: "10:42", language: "Python 3.11", execTimeMs: 80 },
  { id: "s-204", userId: "u-2", userName: "Karthik", userEmail: "karthik@softwarewing.org", contestId: "c-1", problemId: "p-c", problemCode: "C", status: "ACCEPTED", scoreAwarded: 200, timestamp: BASE_TIME + 49 * 60 * 1000, timeFormatted: "10:49", language: "Python 3.11", execTimeMs: 71 },

  // Priya (Rank 3: Solved A, B -> 250 pts)
  { id: "s-301", userId: "u-3", userName: "Priya", userEmail: "priya@softwarewing.org", contestId: "c-1", problemId: "p-a", problemCode: "A", status: "ACCEPTED", scoreAwarded: 100, timestamp: BASE_TIME + 18 * 60 * 1000, timeFormatted: "10:18", language: "Java 21", execTimeMs: 120 },
  { id: "s-302", userId: "u-3", userName: "Priya", userEmail: "priya@softwarewing.org", contestId: "c-1", problemId: "p-b", problemCode: "B", status: "ACCEPTED", scoreAwarded: 150, timestamp: BASE_TIME + 38 * 60 * 1000, timeFormatted: "10:38", language: "Java 21", execTimeMs: 145 },
  { id: "s-303", userId: "u-3", userName: "Priya", userEmail: "priya@softwarewing.org", contestId: "c-1", problemId: "p-c", problemCode: "C", status: "TIME_LIMIT_EXCEEDED", scoreAwarded: 0, timestamp: BASE_TIME + 55 * 60 * 1000, timeFormatted: "10:55", language: "Java 21", execTimeMs: 2005 },

  // Rahul (Rank 4: Solved A -> 100 pts)
  { id: "s-401", userId: "u-4", userName: "Rahul", userEmail: "rahul@softwarewing.org", contestId: "c-1", problemId: "p-a", problemCode: "A", status: "ACCEPTED", scoreAwarded: 100, timestamp: BASE_TIME + 12 * 60 * 1000, timeFormatted: "10:12", language: "C++20", execTimeMs: 10 },
  { id: "s-402", userId: "u-4", userName: "Rahul", userEmail: "rahul@softwarewing.org", contestId: "c-1", problemId: "p-b", problemCode: "B", status: "WRONG_ANSWER", scoreAwarded: 0, timestamp: BASE_TIME + 29 * 60 * 1000, timeFormatted: "10:29", language: "C++20", execTimeMs: 18 },
  { id: "s-403", userId: "u-4", userName: "Rahul", userEmail: "rahul@softwarewing.org", contestId: "c-1", problemId: "p-b", problemCode: "B", status: "COMPILATION_ERROR", scoreAwarded: 0, timestamp: BASE_TIME + 35 * 60 * 1000, timeFormatted: "10:35", language: "C++20", execTimeMs: 0 },

  // Ananya Roy (Rank 5: Solved A -> 100 pts, later time)
  { id: "s-501", userId: "u-5", userName: "Ananya", userEmail: "ananya@softwarewing.org", contestId: "c-1", problemId: "p-a", problemCode: "A", status: "ACCEPTED", scoreAwarded: 100, timestamp: BASE_TIME + 25 * 60 * 1000, timeFormatted: "10:25", language: "Go 1.22", execTimeMs: 8 },
  { id: "s-502", userId: "u-5", userName: "Ananya", userEmail: "ananya@softwarewing.org", contestId: "c-1", problemId: "p-b", problemCode: "B", status: "RUNTIME_ERROR", scoreAwarded: 0, timestamp: BASE_TIME + 45 * 60 * 1000, timeFormatted: "10:45", language: "Go 1.22", execTimeMs: 5 },

  // Rohan Gupta (Rank 6: Solved A)
  { id: "s-601", userId: "u-6", userName: "Rohan", userEmail: "rohan@softwarewing.org", contestId: "c-1", problemId: "p-a", problemCode: "A", status: "ACCEPTED", scoreAwarded: 100, timestamp: BASE_TIME + 30 * 60 * 1000, timeFormatted: "10:30", language: "Rust 1.76", execTimeMs: 2 },
  
  // Dev Patel (Rank 7: Attempts only)
  { id: "s-701", userId: "u-7", userName: "Dev", userEmail: "dev@softwarewing.org", contestId: "c-1", problemId: "p-a", problemCode: "A", status: "WRONG_ANSWER", scoreAwarded: 0, timestamp: BASE_TIME + 15 * 60 * 1000, timeFormatted: "10:15", language: "JavaScript", execTimeMs: 60 },

  // Sneha Reddy (Rank 8: Attempts only)
  { id: "s-801", userId: "u-8", userName: "Sneha", userEmail: "sneha@softwarewing.org", contestId: "c-1", problemId: "p-b", problemCode: "B", status: "COMPILATION_ERROR", scoreAwarded: 0, timestamp: BASE_TIME + 20 * 60 * 1000, timeFormatted: "10:20", language: "Python 3.11", execTimeMs: 0 }
];

/**
 * Derives the dynamic Leaderboard from raw submissions state.
 */
export function calculateLeaderboard(
  problems: Problem[],
  submissions: Submission[],
  registeredParticipants: User[] = []
): LeaderboardEntry[] {
  // Map of userId -> LeaderboardEntry
  const userMap: Record<string, {
    userId: string;
    userName: string;
    userEmail: string;
    submissions: Submission[];
  }> = {};

  // Pre-populate with all registered participants so they show on live leaderboard
  for (const part of registeredParticipants) {
    if (!part.id) continue;
    const key = part.id;
    userMap[key] = {
      userId: key,
      userName: part.name || "Participant",
      userEmail: part.email || `${(part.name || "participant").toLowerCase().replace(/[^a-z0-9]/g, "")}@softwarewing.org`,
      submissions: [],
    };
  }

  // Group submissions by user (using userId or userName key to prevent collisions)
  for (const sub of submissions) {
    const key = (sub.userId && sub.userId !== "mock_user_id")
      ? sub.userId
      : (sub.userName ? `u-${sub.userName.toLowerCase().replace(/[^a-z0-9]/g, "")}` : sub.userId || "mock_user_id");

    if (!userMap[key]) {
      const email = sub.userEmail || `${sub.userName.toLowerCase().replace(/[^a-z0-9]/g, "")}@softwarewing.org`;
      userMap[key] = {
        userId: key,
        userName: sub.userName,
        userEmail: email,
        submissions: []
      };
    }
    userMap[key].submissions.push(sub);
  }

  const leaderboard: LeaderboardEntry[] = [];

  for (const userId in userMap) {
    const userSubmissions = userMap[userId].submissions;
    const userName = userMap[userId].userName;
    const userEmail = userMap[userId].userEmail;

    const problemSummaries: Record<string, ProblemAttemptSummary> = {};
    let totalScore = 0;
    let solvedCount = 0;
    let totalAttempts = userSubmissions.length;
    let lastAcceptedTimestamp = 0;

    // Initialize problem summaries for all problems in contest
    for (const prob of problems) {
      problemSummaries[prob.code] = {
        problemId: prob.id,
        problemCode: prob.code,
        status: "NOT_ATTEMPTED",
        attemptsCount: 0,
        scoreAwarded: 0,
        maxScore: prob.score,
      };
    }

    // Process user submissions per problem
    for (const prob of problems) {
      const summary = problemSummaries[prob.code];
      const probSubmissions = userSubmissions.filter(
        (s) => s.problemCode === prob.code || s.problemId === prob.id
      );

      if (probSubmissions.length === 0) continue;

      summary.attemptsCount = probSubmissions.length;

      const sortedProbSubs = [...probSubmissions].sort(
        (a, b) => a.timestamp - b.timestamp
      );
      summary.latestTimeFormatted =
        sortedProbSubs[sortedProbSubs.length - 1].timeFormatted;

      let highestScore = 0;
      let isFullyAccepted = false;
      let acceptedSubTime = 0;
      let firstAcceptedFormatted = "";

      for (const sub of sortedProbSubs) {
        const subScore = Number(sub.scoreAwarded ?? 0);
        if (subScore > highestScore) {
          highestScore = subScore;
        }

        const maxPossibleScore = prob.score || 100;
        if (
          (sub.status === "ACCEPTED" || subScore >= maxPossibleScore) &&
          !isFullyAccepted
        ) {
          isFullyAccepted = true;
          acceptedSubTime = sub.timestamp;
          firstAcceptedFormatted = sub.timeFormatted;
        }
      }

      const maxProbScore = prob.score || 100;

      if (isFullyAccepted || highestScore >= maxProbScore) {
        summary.status = "ACCEPTED";
        summary.scoreAwarded = Math.max(highestScore, maxProbScore);
        summary.firstAcceptedTimeFormatted = firstAcceptedFormatted;
        totalScore += summary.scoreAwarded;
        solvedCount += 1;

        if (acceptedSubTime > lastAcceptedTimestamp) {
          lastAcceptedTimestamp = acceptedSubTime;
        }
      } else if (highestScore > 0) {
        summary.status = "PARTIAL";
        summary.scoreAwarded = highestScore;
        totalScore += highestScore;
      } else {
        summary.status = "WRONG_ANSWER";
        summary.scoreAwarded = 0;
      }
    }

    leaderboard.push({
      rank: 0, // Will be set after sorting
      userId,
      userName,
      userEmail,
      totalScore,
      solvedCount,
      totalAttempts,
      lastAcceptedTimestamp,
      problemSummaries
    });
  }

  // Sort leaderboard: Total Score (desc), Solved Count (desc), Last Accepted Timestamp (asc)
  leaderboard.sort((a, b) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
    if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount;
    if (a.lastAcceptedTimestamp !== b.lastAcceptedTimestamp) {
      if (a.lastAcceptedTimestamp === 0) return 1;
      if (b.lastAcceptedTimestamp === 0) return -1;
      return a.lastAcceptedTimestamp - b.lastAcceptedTimestamp;
    }
    return a.userName.localeCompare(b.userName);
  });

  // Assign ranks
  leaderboard.forEach((entry, index) => {
    entry.rank = index + 1;
  });

  return leaderboard;
}

/**
 * Derives aggregate contest statistics and problem-wise stats from raw submissions.
 */
export function calculateContestStats(
  problems: Problem[],
  submissions: Submission[],
  totalRegisteredParticipants: number
): ContestStats {
  let acceptedCount = 0;
  let wrongAnswerCount = 0;
  let compilationErrorCount = 0;
  let runtimeErrorCount = 0;
  let timeLimitExceededCount = 0;

  // Track per-problem metrics
  const probMetrics: Record<string, { attempts: number; solvedUsers: Set<string> }> = {};

  for (const prob of problems) {
    probMetrics[prob.code] = { attempts: 0, solvedUsers: new Set<string>() };
  }

  for (const sub of submissions) {
    if (sub.status === "ACCEPTED") acceptedCount += 1;
    else if (sub.status === "WRONG_ANSWER") wrongAnswerCount += 1;
    else if (sub.status === "COMPILATION_ERROR") compilationErrorCount += 1;
    else if (sub.status === "RUNTIME_ERROR") runtimeErrorCount += 1;
    else if (sub.status === "TIME_LIMIT_EXCEEDED") timeLimitExceededCount += 1;

    if (probMetrics[sub.problemCode]) {
      probMetrics[sub.problemCode].attempts += 1;
      if (sub.status === "ACCEPTED") {
        probMetrics[sub.problemCode].solvedUsers.add(sub.userId);
      }
    }
  }

  const problemStats: ProblemStat[] = problems.map((prob) => {
    const code = prob.code;
    const totalAttempts = probMetrics[code]?.attempts || 0;
    const totalSolved = probMetrics[code]?.solvedUsers.size || 0;
    const successRate = totalAttempts > 0 ? Number(((totalSolved / totalAttempts) * 100).toFixed(1)) : 0;

    return {
      problemId: prob.id,
      problemCode: prob.code,
      title: prob.title,
      totalAttempts,
      solvedCount: totalSolved,
      successRate
    };
  });

  // Identify most solved & hardest problem
  let mostSolved = problemStats[0]?.problemCode || "A";
  let maxSolvedCount = -1;

  let hardest = problemStats[0]?.problemCode || "A";
  let minSuccessRate = 101;

  for (const pStat of problemStats) {
    if (pStat.solvedCount > maxSolvedCount) {
      maxSolvedCount = pStat.solvedCount;
      mostSolved = pStat.problemCode;
    }
    if (pStat.successRate < minSuccessRate) {
      minSuccessRate = pStat.successRate;
      hardest = pStat.problemCode;
    }
  }

  // Count unique submitting users from actual submissions
  const uniqueSubmittingUsers = new Set(submissions.map((s) => s.userId));
  const actualParticipantsCount = Math.max(totalRegisteredParticipants, uniqueSubmittingUsers.size);

  return {
    totalParticipants: actualParticipantsCount,
    totalSubmissions: submissions.length,
    acceptedCount,
    wrongAnswerCount,
    compilationErrorCount,
    runtimeErrorCount,
    timeLimitExceededCount,
    mostSolvedProblem: mostSolved,
    hardestProblem: hardest,
    problemStats
  };
}
