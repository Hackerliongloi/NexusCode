import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAttemptDeadline, getContestDuration, getContestWindowStatus } from '@/lib/contestTiming';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const rawCode = (await params).code;
    const code = decodeURIComponent(rawCode || '').trim().toUpperCase();
    
    const contest = await prisma.contest.findFirst({
      where: {
        OR: [
          { code },
          { code: code.replace(/\s+/g, '') }
        ]
      },
      include: {
        problems: {
          include: {
            testCases: {
              where: { isHidden: false },
            }
          },
          orderBy: { code: 'asc' }
        }
      }
    });

    if (!contest) {
      return NextResponse.json({ error: 'Contest not found' }, { status: 404 });
    }

    const mappedProblems = contest.problems.map((p: any) => ({
      ...p,
      title: p.title || p.name,
      name: p.name || p.title,
      maxScore: p.maxScore || p.score || 100,
      score: p.score || p.maxScore || 100,
    }));

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userEmail = searchParams.get('userEmail') || searchParams.get('email');
    const isPreview = searchParams.get('preview') === 'true' || searchParams.get('isOrganizer') === 'true';

    const now = new Date();
    const status = isPreview ? 'LIVE' : getContestWindowStatus(contest, now);
    const isNotStarted = status === 'UPCOMING';
    const isEnded = status === 'ENDED';

    let isFinished = false;
    let attemptEndsAt: number | null = null;
    let targetUserId = userId;

    if (userEmail && !targetUserId) {
      const u = await prisma.user.findUnique({ where: { email: userEmail } });
      if (u) targetUserId = u.id;
    }

    if (targetUserId || userEmail) {
      try {
        const participant = await prisma.contestParticipant.findFirst({
          where: {
            contestId: contest.id,
            OR: [
              ...(targetUserId ? [{ userId: targetUserId }] : []),
              ...(userEmail ? [{ user: { email: userEmail } }] : [])
            ]
          }
        });
        if (participant) {
          attemptEndsAt = getAttemptDeadline(contest, participant.joinedAt);
          isFinished = Boolean(participant.isFinished || participant.finishedAt || now.getTime() >= attemptEndsAt);
        }
      } catch (err) {
        console.error('Error fetching participant status:', err);
      }
    }

    return NextResponse.json({
      id: contest.id,
      code: contest.code,
      name: contest.name || contest.title || 'Coding Contest',
      title: contest.title || contest.name || 'Coding Contest',
      description: contest.description || '',
      status,
      startTime: contest.startTime,
      endTime: contest.endTime,
      durationMinutes: getContestDuration(contest),
      attemptEndsAt,
      totalParticipants: contest.totalParticipants || 0,
      creatorEmail: contest.creatorEmail,
      createdAt: contest.createdAt,
      problems: mappedProblems,
      isFinished,
      isNotStarted: !!isNotStarted,
      isEnded: !!isEnded
    });
  } catch (error: any) {
    console.error('Error fetching contest:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}


