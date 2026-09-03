import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(
  request: Request
) {
  try {
    const { problemId, input, expectedOutput, isHidden, points } = await request.json();

    if (!problemId) return NextResponse.json({ error: 'Problem ID required' }, { status: 400 });

    const testCase = await prisma.testCase.create({
      data: {
        problemId,
        input: input || '',
        expectedOutput: expectedOutput || '',
        isHidden: Boolean(isHidden)
      }
    });

    return NextResponse.json(testCase);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to add testcase' }, { status: 500 });
  }
}

export async function DELETE(
  request: Request
) {
  try {
    const { testCaseId } = await request.json();
    if (!testCaseId) return NextResponse.json({ error: 'TestCase ID required' }, { status: 400 });

    await prisma.testCase.delete({ where: { id: testCaseId } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to delete testcase' }, { status: 500 });
  }
}
