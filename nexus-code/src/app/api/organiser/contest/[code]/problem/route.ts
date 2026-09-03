import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const contestCode = (await params).code.toUpperCase();

  try {
    const { problemId, code, name, description, timeLimit, memoryLimit, maxScore } = await request.json();

    const contest = await prisma.contest.findUnique({ where: { code: contestCode } });
    if (!contest) return NextResponse.json({ error: 'Contest not found' }, { status: 404 });

    if (!code || !name) {
      return NextResponse.json({ error: 'Problem code and name are required' }, { status: 400 });
    }

    const uppercaseProbCode = code.toUpperCase().trim();
    const parsedTimeLimit = parseFloat(timeLimit) || 1.0;
    const parsedMemoryLimit = parseInt(memoryLimit) || 256;
    const parsedMaxScore = parseInt(maxScore) || 100;

    let problem;
    if (problemId) {
      // Update existing problem
      problem = await prisma.problem.update({
        where: { id: problemId },
        data: {
          code: uppercaseProbCode,
          name,
          title: name,
          description: description || '',
          timeLimit: parsedTimeLimit,
          memoryLimit: parsedMemoryLimit,
          maxScore: parsedMaxScore,
          score: parsedMaxScore
        }
      });
    } else {
      // Create new problem
      problem = await prisma.problem.create({
        data: {
          contestId: contest.id,
          code: uppercaseProbCode,
          name,
          title: name,
          description: description || '',
          timeLimit: parsedTimeLimit,
          memoryLimit: parsedMemoryLimit,
          maxScore: parsedMaxScore,
          score: parsedMaxScore
        }
      });
    }

    return NextResponse.json({
      ...problem,
      name: problem.title,
      maxScore: problem.score
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to save problem' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request
) {
  try {
    const { problemId } = await request.json();
    if (!problemId) return NextResponse.json({ error: 'Problem ID required' }, { status: 400 });

    await prisma.testCase.deleteMany({ where: { problemId } });
    await prisma.submission.deleteMany({ where: { problemId } });
    await prisma.problem.delete({ where: { id: problemId } });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete problem' }, { status: 500 });
  }
}
