import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const code = (await params).code.toUpperCase();

  try {
    const contest = await prisma.contest.findUnique({
      where: { code },
      include: {
        problems: {
          include: {
            testCases: true,
          },
          orderBy: { code: 'asc' }
        },
        submissions: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        _count: {
          select: {
            submissions: true,
          }
        }
      }
    });

    if (!contest) {
      return NextResponse.json({ error: 'Contest not found' }, { status: 404 });
    }

    return NextResponse.json(contest);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Error fetching contest' }, { status: 500 });
  }
}


export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const code = (await params).code.toUpperCase();

  try {
    const contest = await prisma.contest.findUnique({ where: { code } });
    if (!contest) return NextResponse.json({ error: 'Contest not found' }, { status: 404 });

    const body = await request.json();
    const { name, title, description, status, startTime, endTime, resetParticipants } = body;

    const dataToUpdate: any = {};
    if (name !== undefined) {
      dataToUpdate.name = name;
      dataToUpdate.title = name;
    }
    if (title !== undefined) dataToUpdate.title = title;
    if (description !== undefined) dataToUpdate.description = description;
    if (status !== undefined) dataToUpdate.status = status;

    if (startTime !== undefined) {
      dataToUpdate.startTime = startTime ? new Date(startTime) : new Date();
    }
    if (endTime !== undefined) {
      dataToUpdate.endTime = endTime ? new Date(endTime) : new Date(Date.now() + 2 * 60 * 60 * 1000);
    }

    const updatedContest = await prisma.contest.update({
      where: { id: contest.id },
      data: dataToUpdate
    });

    if (resetParticipants) {
      await prisma.contestParticipant.deleteMany({ where: { contestId: contest.id } });
      await prisma.submission.deleteMany({ where: { contestId: contest.id } });
      await prisma.contest.update({
        where: { id: contest.id },
        data: { totalParticipants: 0 }
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Contest updated successfully',
      contest: updatedContest
    });
  } catch (error: any) {
    console.error('Error updating contest:', error);
    return NextResponse.json({ error: error.message || 'Failed to update contest' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const code = (await params).code.toUpperCase();

  try {
    const contest = await prisma.contest.findUnique({ where: { code } });
    if (!contest) return NextResponse.json({ error: 'Contest not found' }, { status: 404 });

    // Cascade delete related records
    await prisma.testCase.deleteMany({ where: { problem: { contestId: contest.id } } });
    await prisma.submission.deleteMany({ where: { contestId: contest.id } });
    await prisma.problem.deleteMany({ where: { contestId: contest.id } });
    await prisma.contestParticipant.deleteMany({ where: { contestId: contest.id } });
    await prisma.contest.delete({ where: { id: contest.id } });

    return NextResponse.json({ success: true, message: `Contest ${code} deleted.` });

  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete contest' }, { status: 500 });
  }
}

