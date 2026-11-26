import { NextResponse } from 'next/server';
import { submitToJudge0, LANGUAGE_IDS, isOutputMatching } from '@/lib/judge0';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body.language !== 'string' || typeof body.sourceCode !== 'string' || !body.sourceCode.trim()) {
    return NextResponse.json({ error: 'Language and source code are required' }, { status: 400 });
  }
  const { language, sourceCode, input, expectedOutput, timeLimit, memoryLimit } = body;

  const langId = LANGUAGE_IDS[language.toLowerCase()];
  if (!langId) return NextResponse.json({ error: 'Unsupported language' }, { status: 400 });

  try {
    const timeLimitSec = timeLimit ? parseFloat(timeLimit) : 2.0;
    const memoryLimitKb = memoryLimit ? parseInt(memoryLimit) * 1024 : 256 * 1024;

    const result = await submitToJudge0(
      sourceCode,
      langId,
      input || '',
      expectedOutput || '',
      timeLimitSec,
      memoryLimitKb
    );

    const compilerError = result.compile_output || result.stderr || result.message;
    const statusId = result.status?.id;
    const statusDesc = result.status?.description || 'Executed';

    const isMatch = isOutputMatching(result.stdout, expectedOutput);

    let verdict = statusDesc;
    let passed = false;

    if ((statusId === 3 || statusId === 4) && isMatch) {
      verdict = 'Accepted';
      passed = true;
    } else if (statusId === 3 || statusId === 4) {
      verdict = 'Wrong Answer';
    } else if (statusId === 5 || statusDesc.toLowerCase().includes('time limit')) {
      verdict = 'Time Limit Exceeded';
    } else if (statusId === 6) {
      verdict = 'Compilation Error';
    } else if (statusDesc.toLowerCase().includes('memory limit') || result.memory > memoryLimitKb) {
      verdict = 'Memory Limit Exceeded';
    } else if (statusId >= 7 && statusId <= 12) {
      verdict = statusDesc.startsWith('Runtime Error') ? statusDesc : 'Runtime Error';
    }

    return NextResponse.json({
      status: verdict,
      stdout: result.stdout !== null && result.stdout !== undefined ? result.stdout : (compilerError ? null : '(No output produced)'),
      stderr: compilerError || null,
      time: result.time || '0.00',
      passed
    });
  } catch (error: any) {
    return NextResponse.json({
      status: 'Execution Error',
      stdout: null,
      stderr: error.message || 'Execution failed',
      time: '0.00',
      passed: false
    });
  }
}
