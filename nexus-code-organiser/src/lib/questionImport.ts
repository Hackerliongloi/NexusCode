import { parse } from "csv-parse/sync";
import { MAX_QUESTION_CSV_BYTES, QUESTION_CSV_HEADERS } from "./csv";

const MAX_INT = 2_147_483_647;

export class QuestionInputError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = "QuestionInputError";
  }
}

function requireRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new QuestionInputError("Expected form fields.");
  }
  return value as Record<string, unknown>;
}

function requireText(value: unknown, label: string) {
  if (typeof value !== "string" || value.includes("\0")) {
    throw new QuestionInputError(`${label} must be text.`);
  }
  return value;
}

function requireNumber(value: unknown, label: string, minimum?: number) {
  if (minimum === undefined) {
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      throw new QuestionInputError(`${label} must be a positive number.`);
    }
  } else if (typeof value !== "number" || !Number.isInteger(value) || value < minimum || value > MAX_INT) {
    throw new QuestionInputError(`${label} must be a whole number from ${minimum} to ${MAX_INT}.`);
  }
  return value;
}

export function questionValues(value: unknown) {
  const fields = requireRecord(value);
  const title = requireText(fields.title, "Title").trim();
  const description = requireText(fields.description, "Description");
  if (!title) throw new QuestionInputError("A title is required.");
  return {
    title, description,
    timeLimit: requireNumber(fields.timeLimit, "Time limit"),
    memoryLimit: requireNumber(fields.memoryLimit, "Memory limit", 1),
    maxScore: requireNumber(fields.maxScore, "Maximum score", 1),
  };
}

export function testCaseValues(value: unknown) {
  const fields = requireRecord(value);
  if (typeof fields.isHidden !== "boolean") throw new QuestionInputError("Visibility must be sample or hidden.");
  return {
    input: requireText(fields.input, "Input"),
    expectedOutput: requireText(fields.expectedOutput, "Expected output"),
    explanation: requireText(fields.explanation, "Explanation").trim() || null,
    isHidden: fields.isHidden,
    points: requireNumber(fields.points, "Points", 0),
  };
}

export type ImportedQuestion = ReturnType<typeof questionValues> & {
  code: string;
  testCases: ReturnType<typeof testCaseValues>[];
};

export async function readQuestionUpload(request: Request) {
  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".csv")) {
    throw new QuestionInputError("Choose a .csv file using the question template.");
  }
  if (file.size > MAX_QUESTION_CSV_BYTES) {
    throw new QuestionInputError("The CSV must be 1 MB or smaller.", 413);
  }

  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw new QuestionInputError("Save the file as a UTF-8 CSV and try again.");
  }
  return readQuestionCsv(source);
}

export function readQuestionCsv(source: string): ImportedQuestion[] {
  let rows: string[][];
  try {
    rows = parse(source, { bom: true, skip_empty_lines: true });
  } catch (error) {
    const line = error && typeof error === "object" && "lines" in error && typeof error.lines === "number"
      ? ` near line ${error.lines}`
      : "";
    throw new QuestionInputError(`Invalid CSV${line}. Check the column count and quoting against the template.`);
  }

  const [headers, ...records] = rows;
  if (!headers || headers.length !== QUESTION_CSV_HEADERS.length ||
    !QUESTION_CSV_HEADERS.every((header, index) => header === headers[index])) {
    throw new QuestionInputError("The CSV headers must match the template in the same order.");
  }
  if (!records.length) throw new QuestionInputError("Add at least one question to the CSV.");

  const questions = new Map<string, ImportedQuestion>();
  for (const [index, row] of records.entries()) {
    const [rawCode, title, description, time, memory, score, input, expectedOutput, hidden, points, explanation] = row;
    const code = rawCode.trim().toUpperCase();
    try {
      if (!/^[A-Z][A-Z0-9_-]*$/.test(code)) {
        throw new QuestionInputError("Code must start with a letter and use letters, numbers, hyphens, or underscores.");
      }
      if (!description.trim()) throw new QuestionInputError("A problem statement is required.");
      const values = questionValues({
        title, description,
        timeLimit: csvNumber(time), memoryLimit: csvNumber(memory), maxScore: csvNumber(score),
      });
      const hasTestCase = [input, expectedOutput, hidden, points, explanation].some((field) => field !== "");
      if (hasTestCase && !/^(true|false)$/i.test(hidden.trim())) {
        throw new QuestionInputError("is_hidden must be true or false when including a test case.");
      }
      const testCase = hasTestCase ? testCaseValues({
        input, expectedOutput, explanation,
        isHidden: hidden.trim().toLowerCase() === "true", points: csvNumber(points),
      }) : undefined;
      const existing = questions.get(code);
      if (existing) {
        if (existing.title !== values.title || existing.description !== values.description ||
          existing.timeLimit !== values.timeLimit || existing.memoryLimit !== values.memoryLimit ||
          existing.maxScore !== values.maxScore) {
          throw new QuestionInputError(`Question ${code} has conflicting details. Repeat the same question details for each of its test cases.`);
        }
        if (testCase) existing.testCases.push(testCase);
      } else {
        questions.set(code, { code, ...values, testCases: testCase ? [testCase] : [] });
      }
    } catch (error) {
      if (error instanceof QuestionInputError) {
        throw new QuestionInputError(`CSV row ${index + 2}. ${error.message}`);
      }
      throw error;
    }
  }
  return [...questions.values()];
}

function csvNumber(value: string) {
  const text = value.trim();
  return /^(?:\d+(?:\.\d+)?|\.\d+)$/.test(text) ? Number(text) : NaN;
}
