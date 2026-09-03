import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const rawCode = (await params).code;
    const contestCode = decodeURIComponent(rawCode || '').trim().toUpperCase();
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

    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const userEmail = searchParams.get('userEmail') || searchParams.get('email');

    let targetUserId = userId;
    if (userEmail && !targetUserId) {
      const u = await prisma.user.findUnique({ where: { email: userEmail } });
      if (u) targetUserId = u.id;
    }

    let submissions: any[] = [];
    if (targetUserId || userEmail) {
      try {
        submissions = await prisma.submission.findMany({
          where: {
            contestId: contest.id,
            OR: [
              ...(targetUserId ? [{ userId: targetUserId }] : []),
              ...(userEmail ? [{ user: { email: userEmail } }] : [])
            ]
          },
          orderBy: { timestamp: 'desc' },
          include: {
            problem: {
              include: {
                testCases: true
              }
            }
          }
        });
      } catch (subErr) {
        console.error('Error querying submissions:', subErr);
      }
    }

    const mappedSubmissions = submissions.map((sub: any) => ({
      ...sub,
      totalCases: sub.problem?.testCases ? sub.problem.testCases.length : undefined,
      maxScore: sub.problem?.score || sub.problem?.maxScore || 100
    }));

    return NextResponse.json({ submissions: mappedSubmissions });
  } catch (error: any) {
    console.error('Error fetching user submissions:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
