import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const contests = await prisma.contest.findMany({
      include: {
        _count: {
          select: {
            problems: true,
            submissions: true,
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(contests);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch contests' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const { code, name, durationHours, description, startTime: reqStartTime, endTime: reqEndTime } = await request.json();

    if (!code || !name) {
      return NextResponse.json({ error: 'Contest code and name are required' }, { status: 400 });
    }

    const uppercaseCode = code.toUpperCase().trim();
    const duration = Number(durationHours ?? 2);
    if (!Number.isFinite(duration) || duration <= 0) {
      return NextResponse.json({ error: 'Duration must be positive' }, { status: 400 });
    }
    const startTime = reqStartTime ? new Date(reqStartTime) : new Date();
    const endTime = reqEndTime ? new Date(reqEndTime) : new Date(startTime.getTime() + duration * 60 * 60 * 1000);

    if (!Number.isFinite(startTime.getTime()) || !Number.isFinite(endTime.getTime()) || endTime <= startTime) {
      return NextResponse.json({ error: 'Choose a valid contest window with an end after the start' }, { status: 400 });
    }

    const existing = await prisma.contest.findUnique({
      where: { code: uppercaseCode }
    });

    if (existing) {
      return NextResponse.json({ error: `Contest code ${uppercaseCode} already exists.` }, { status: 400 });
    }

    const contest = await prisma.contest.create({
      data: {
        code: uppercaseCode,
        name,
        title: name,
        description: description || 'Coding Contest',
        startTime,
        endTime,
        durationMinutes: Math.max(1, Math.round(duration * 60)),
      }
    });

    return NextResponse.json(contest);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to create contest' }, { status: 500 });
  }
}

