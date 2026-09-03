import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { submitToJudge0, LANGUAGE_IDS, isOutputMatching } from '@/lib/judge0';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { problemId, language, sourceCode, userId, userName, userEmail } = await request.json();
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

    if (!contest) return NextResponse.json({ error: 'Contest not found' }, { status: 404 });

    const now = new Date();

    if (contest.status === 'ENDED') {
      return NextResponse.json({ error: 'Contest has ended. Submissions are closed.' }, { status: 400 });
    }

    // Allow submissions if contest is LIVE or if current time is between startTime and endTime
    if (contest.status !== 'LIVE') {
      if (contest.startTime && now < new Date(contest.startTime)) {
        return NextResponse.json({ error: 'Contest has not started yet. Submissions are closed.' }, { status: 400 });
      }
      if (contest.endTime && now > new Date(contest.endTime)) {
        return NextResponse.json({ error: 'Contest has ended. Submissions are closed.' }, { status: 400 });
      }
    }

    const problem = await prisma.problem.findUnique({
      where: { id: problemId },
      include: { testCases: true }
    });

    if (!problem) return NextResponse.json({ error: 'Problem not found' }, { status: 404 });

    const langId = LANGUAGE_IDS[language.toLowerCase()];
    if (!langId) return NextResponse.json({ error: 'Unsupported language' }, { status: 400 });

    // Ensure user exists in database and retrieve correct details
    if (!userEmail && !userId) {
      return NextResponse.json({ error: 'Authenticated user email or ID required for submission.' }, { status: 401 });
    }

    let dbUser: any = null;
    if (userEmail) {
      dbUser = await prisma.user.upsert({
        where: { email: userEmail },
        update: { name: userName && userName !== 'Participant' ? userName : undefined },
        create: {
          id: userId || undefined,
          email: userEmail,
          name: userName || 'Participant',
          role: 'PARTICIPANT'
        }
      });
    } else {
      dbUser = await prisma.user.findUnique({ where: { id: userId } });
      if (!dbUser) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }
    }

    const finalUserName = dbUser.name || userName || 'Participant';
    const targetUserId = dbUser.id;

    // Check if user has already completed the contest
    const existingPart = await prisma.contestParticipant.findFirst({
      where: {
        userId: targetUserId,
        contestId: contest.id
      }
    });

    if (contest.status !== 'LIVE' && existingPart && (existingPart.isFinished || existingPart.finishedAt)) {
      return NextResponse.json({ error: 'You have already submitted your test for this contest.' }, { status: 400 });
    }

    const problemMaxScore = problem.score || problem.maxScore || 100;

    const defaultTestCases = problem.code === 'A' ? [
      { input: '2\n3\n1 2 3\n4\n2 4 6 8', expectedOutput: '2\n6', points: Math.floor(problemMaxScore / 2) },
      { input: '1\n5\n10 20 30 40 50', expectedOutput: '40', points: Math.floor(problemMaxScore / 2) }
    ] : [
      { input: '1\n3\n1 2 3', expectedOutput: '2', points: Math.floor(problemMaxScore / 2) },
      { input: '2\n2\n5 5\n4\n1 2 3 4', expectedOutput: '1\n3', points: Math.floor(problemMaxScore / 2) }
    ];

    const testCasesToRun = (problem.testCases && problem.testCases.length > 0)
      ? problem.testCases
      : defaultTestCases;

    const totalCasesCount = testCasesToRun.length;

    let totalPoints = 0;
    let passedCases = 0;
    let maxExecutionTime = 0;
    let firstFailedVerdict: string | null = null;

    const timeLimitSec = Number(problem.timeLimit) || 1.0;
    const memoryLimitKb = (Number(problem.memoryLimit) || 256) * 1024;

    for (let i = 0; i < testCasesToRun.length; i++) {
      const testCase = testCasesToRun[i];
      const casePoints = (testCase as any).points && (testCase as any).points > 0
        ? (testCase as any).points
        : Math.floor(problemMaxScore / totalCasesCount);

      try {
        const result = await submitToJudge0(
          sourceCode,
          langId,
          testCase.input,
          testCase.expectedOutput,
          timeLimitSec,
          memoryLimitKb
        );
        
        const execTime = parseFloat(result.time || "0");
        if (execTime > maxExecutionTime) maxExecutionTime = execTime;

        const statusId = result.status?.id;
        const statusDesc = result.status?.description || '';

        // Check output match (accept if Judge0 status is 3 or normalized output matches expectedOutput without compilation/runtime error)
        const isMatch = isOutputMatching(result.stdout, testCase.expectedOutput);
        const isNoCompileErr = statusId !== 6 && statusId !== 5 && !(statusId >= 7 && statusId <= 12);

        if (statusId === 3 || (isNoCompileErr && isMatch)) {
          totalPoints += casePoints;
          passedCases += 1;
        } else {
          if (!firstFailedVerdict) {
            if (statusId === 6) {
              firstFailedVerdict = 'Compilation Error';
            } else if (statusId === 5 || statusDesc.toLowerCase().includes('time limit')) {
              firstFailedVerdict = 'Time Limit Exceeded';
            } else if (statusDesc.toLowerCase().includes('memory limit') || (result.memory && result.memory > memoryLimitKb)) {
              firstFailedVerdict = 'Memory Limit Exceeded';
            } else if (statusId >= 7 && statusId <= 12) {
              firstFailedVerdict = `Runtime Error`;
            } else {
              firstFailedVerdict = 'Wrong Answer';
            }
          }
          if (statusId === 6) break; // Break early on compilation error
        }
      } catch (error) {
        console.error('Judge0 Execution Error:', error);
        if (!firstFailedVerdict) firstFailedVerdict = 'Execution Error';
      }
    }

    if (passedCases === totalCasesCount) {
      totalPoints = problemMaxScore;
    }

    const verdict = passedCases === totalCasesCount
      ? 'Accepted'
      : passedCases > 0
      ? 'Partial'
      : (firstFailedVerdict || 'Wrong Answer');

    const submission = await prisma.submission.create({
      data: {
        userId: targetUserId,
        userName: finalUserName,
        contestId: contest.id,
        problemId: problem.id,
        problemCode: problem.code,
        verdict,
        score: totalPoints,
        scoreAwarded: totalPoints,
        passedCases,
        executionTime: maxExecutionTime,
        execTimeMs: Math.round(maxExecutionTime * 1000),
        timeFormatted: new Date().toLocaleTimeString(),
        language,
        sourceCode,
        timestamp: new Date()
      }
    });

    return NextResponse.json({
      id: submission.id,
      submissionId: submission.id,
      problemId: problem.id,
      problemCode: problem.code,
      language,
      sourceCode: submission.sourceCode,
      verdict,
      score: totalPoints,
      maxScore: problemMaxScore,
      passedCases,
      totalCases: totalCasesCount,
      executionTime: `${maxExecutionTime.toFixed(3)}s`,
      timestamp: submission.timestamp
    });
  } catch (err: any) {
    console.error('Submit API Error:', err);
    return NextResponse.json({ error: err.message || 'Submission failed' }, { status: 500 });
  }
}
