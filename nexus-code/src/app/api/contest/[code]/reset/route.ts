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
    const userId = body.userId || 'mock_user_id';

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

    // Reset participant isFinished status and delete existing attempt records if any
    await prisma.contestParticipant.deleteMany({
      where: {
        contestId: contest.id,
        ...(userId ? { userId } : {})
      }
    });

    const participantCount = await prisma.contestParticipant.count({
      where: { contestId: contest.id }
    });

    await prisma.contest.update({
      where: { id: contest.id },
      data: { totalParticipants: participantCount }
    });

    return NextResponse.json({ success: true, message: 'Contest attempt reset successfully' });
  } catch (error: any) {
    console.error('Error resetting contest attempt:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
