export const LANGUAGE_IDS: Record<string, number> = {
  'c': 50,
  'c++': 54,
  'java': 62,
  'python': 71,
};

function encodeBase64(str: string): string {
  return Buffer.from(str || '', 'utf-8').toString('base64');
}

function decodeBase64(str: string | null | undefined): string | null {
  if (!str) return null;
  try {
    return Buffer.from(str, 'base64').toString('utf-8');
  } catch {
    return str;
  }
}

export function isOutputMatching(stdout: string | null | undefined, expectedOutput: string | null | undefined): boolean {
  if (!expectedOutput || expectedOutput.trim() === '') return true;
  if (stdout === null || stdout === undefined) return false;

  const normalize = (str: string) =>
    str
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(line => line.trimEnd())
      .join('\n')
      .trim();

  return normalize(stdout) === normalize(expectedOutput);
}

export async function submitToJudge0(
  sourceCode: string,
  languageId: number,
  input: string,
  expectedOutput: string,
  cpuTimeLimit?: number,
  memoryLimitKb?: number
) {
  const apiKey = process.env.JUDGE0_API_KEY;
  const isRapidAPI = Boolean(apiKey);

  const judge0Url = isRapidAPI 
    ? (process.env.JUDGE0_URL || 'https://judge0-ce.p.rapidapi.com')
    : 'https://ce.judge0.com';

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (isRapidAPI && apiKey) {
    headers['X-RapidAPI-Key'] = apiKey;
    headers['X-RapidAPI-Host'] = 'judge0-ce.p.rapidapi.com';
  }

  const payload: any = {
    source_code: encodeBase64(sourceCode),
    language_id: languageId,
    stdin: encodeBase64(input || ''),
  };

  if (expectedOutput && expectedOutput.trim()) {
    payload.expected_output = encodeBase64(expectedOutput.trim());
  }

  if (cpuTimeLimit && cpuTimeLimit > 0) {
    payload.cpu_time_limit = cpuTimeLimit;
  }
  if (memoryLimitKb && memoryLimitKb > 0) {
    payload.memory_limit = memoryLimitKb;
  }

  const response = await fetch(`${judge0Url}/submissions?base64_encoded=true&wait=true`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Judge0 API Error (${response.status}): ${errText}`);
  }

  const result = await response.json();

  // Decode all output fields from base64 safely
  return {
    ...result,
    stdout: decodeBase64(result.stdout),
    stderr: decodeBase64(result.stderr),
    compile_output: decodeBase64(result.compile_output),
    message: decodeBase64(result.message),
  };
}
