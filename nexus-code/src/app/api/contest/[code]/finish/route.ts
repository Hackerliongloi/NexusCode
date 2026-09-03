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
    const userId = body.userId;
    const userEmail = body.userEmail || body.email;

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

    if (!userEmail && !userId) {
      return NextResponse.json({ error: 'Authenticated user email or ID required' }, { status: 400 });
    }

    let targetUser: any = null;
    if (userEmail) {
      targetUser = await prisma.user.upsert({
        where: { email: userEmail },
        update: { name: body.name || undefined },
        create: {
          id: userId || undefined,
          email: userEmail,
          name: body.name || 'Participant',
          role: 'PARTICIPANT'
        }
      });
    } else {
      targetUser = await prisma.user.findUnique({ where: { id: userId } });
      if (!targetUser) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }
    }

    // Record or update participant in ContestParticipant
    const existingParticipant = await prisma.contestParticipant.findFirst({
      where: {
        userId: targetUser.id,
        contestId: contest.id
      }
    });

    if (existingParticipant) {
      await prisma.contestParticipant.update({
        where: { id: existingParticipant.id },
        data: {
          isFinished: true,
          finishedAt: new Date()
        }
      });
    } else {
      await prisma.contestParticipant.create({
        data: {
          userId: targetUser.id,
          contestId: contest.id,
          isFinished: true,
          finishedAt: new Date()
        }
      });
    }

    // Update total participants count for contest in DB
    const participantCount = await prisma.contestParticipant.count({
      where: { contestId: contest.id }
    });

    await prisma.contest.update({
      where: { id: contest.id },
      data: { totalParticipants: participantCount }
    });

    return NextResponse.json({ success: true, message: 'Contest session ended and saved to database' });
  } catch (error: any) {
    console.error('Error finishing contest:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
