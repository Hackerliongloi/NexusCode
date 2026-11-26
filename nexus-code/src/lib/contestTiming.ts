const MINUTE_MS = 60_000;

type ContestTiming = { startTime: Date; endTime: Date; durationMinutes: number | null };

export function getContestDuration(contest: ContestTiming) {
  if (contest.durationMinutes && contest.durationMinutes > 0) return contest.durationMinutes;
  const minutes = (contest.endTime.getTime() - contest.startTime.getTime()) / MINUTE_MS;
  return minutes > 0 ? Math.max(1, Math.round(minutes)) : 120;
}

export function getAttemptDeadline(contest: ContestTiming, joinedAt: Date) {
  return Math.min(contest.endTime.getTime(), joinedAt.getTime() + getContestDuration(contest) * MINUTE_MS);
}

export function getContestWindowStatus(contest: ContestTiming & { status: string }, now = new Date()) {
  if (contest.status === 'ENDED' || now >= contest.endTime) return 'ENDED';
  if (now < contest.startTime) return 'UPCOMING';
  return 'LIVE';
}
