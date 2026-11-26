import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAttemptDeadline, getContestWindowStatus } from '@/lib/contestTiming';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const rawCode = (await params).code;
    const contestCode = decodeURIComponent(rawCode || '').trim().toUpperCase();
    const body = await request.json().catch(() => ({}));
    const { userId, name, email, image } = body;

    const contest = await prisma.contest.findFirst({
      where: {
        OR: [
          { code: contestCode },
          { code: contestCode.replace(/\s+/g, '') }
        ]
      }
    });

    if (!contest) {
      return NextResponse.json({ error: 'Contest not found' }, { status: 404 });
    }

    const status = getContestWindowStatus(contest);
    if (status === 'UPCOMING') {
      return NextResponse.json(
        { error: `Contest has not started yet. Participation opens at ${contest.startTime.toLocaleString()}.` },
        { status: 400 }
      );
    }
    if (status === 'ENDED') {
      return NextResponse.json({ error: 'Contest has ended. Participation is no longer allowed.' }, { status: 400 });
    }

    if (!email) {
      return NextResponse.json({ error: 'Original Google email required to start the contest. Please sign in with Google.' }, { status: 401 });
    }

    // Save or update user details using original Google email (upsert ensures only 1 user record per email)
    const targetUser = await prisma.user.upsert({
      where: { email },
      update: {
        name: name || undefined,
        image: image || undefined,
      },
      create: {
        id: userId || undefined,
        name: name || 'Participant',
        email,
        image: image || undefined,
        role: 'PARTICIPANT',
      },
    });

    const participant = await prisma.contestParticipant.upsert({
      where: { userId_contestId: { userId: targetUser.id, contestId: contest.id } },
      update: {},
      create: { userId: targetUser.id, contestId: contest.id },
    });
    const attemptEndsAt = getAttemptDeadline(contest, participant.joinedAt);

    if (participant.isFinished || participant.finishedAt || Date.now() >= attemptEndsAt) {
      return NextResponse.json({ error: 'You have already completed this contest. Re-attempting is restricted.' }, { status: 400 });
    }

    // Update total participants count for contest
    const participantCount = await prisma.contestParticipant.count({
      where: { contestId: contest.id }
    });

    await prisma.contest.update({
      where: { id: contest.id },
      data: { totalParticipants: participantCount }
    });

    return NextResponse.json({
      success: true,
      message: 'Participant registered and contest started successfully',
      participantId: participant.id,
      attemptEndsAt,
      user: {
        id: targetUser.id,
        name: targetUser.name,
        email: targetUser.email
      }
    });
  } catch (error: any) {
    console.error('Error starting contest:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
