import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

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

    const now = new Date();
    const isPreview = body.isOrganizer || body.preview;

    if (!isPreview) {
      const startTime = contest.startTime ? new Date(contest.startTime) : null;
      const endTime = contest.endTime ? new Date(contest.endTime) : null;

      if (contest.status === 'ENDED') {
        return NextResponse.json({ error: 'Contest has ended. Participation is no longer allowed.' }, { status: 400 });
      }

      if (contest.status !== 'LIVE') {
        if (startTime && now < startTime) {
          const formattedStart = startTime.toLocaleString();
          return NextResponse.json({ error: `Contest has not started yet. Participation opens at ${formattedStart}.` }, { status: 400 });
        }
        if (endTime && now > endTime) {
          return NextResponse.json({ error: 'Contest has ended. Participation is no longer allowed.' }, { status: 400 });
        }
      }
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

    // Register user as participant in ContestParticipant
    let participant = await prisma.contestParticipant.findFirst({
      where: {
        userId: targetUser.id,
        contestId: contest.id
      }
    });

    if (participant && (participant.isFinished || participant.finishedAt)) {
      return NextResponse.json({ error: 'You have already completed this contest. Re-attempting is restricted.' }, { status: 400 });
    }

    if (!participant) {
      participant = await prisma.contestParticipant.create({
        data: {
          userId: targetUser.id,
          contestId: contest.id,
          joinedAt: new Date(),
          isFinished: false
        }
      });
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
