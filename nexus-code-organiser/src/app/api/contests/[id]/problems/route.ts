import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { checkContestAccess } from "@/lib/contestAccess";
import { QuestionInputError, questionValues, readQuestionUpload, testCaseValues } from "@/lib/questionImport";

type RouteContext = { params: Promise<{ id: string }> };

function mutationError(error: unknown) {
  if (error instanceof QuestionInputError) return Response.json({ error: error.message }, { status: error.status });
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2002") return Response.json({ error: "A question with this code already exists. Refresh and try again." }, { status: 409 });
    if (error.code === "P2025") return Response.json({ error: "The contest, question, or test case was removed. Refresh and try again." }, { status: 404 });
  }
  console.error("Could not save contest questions:", error);
  return Response.json({ error: "Could not save the changes. Please try again." }, { status: 500 });
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const denied = await checkContestAccess(id);
    if (denied) return denied;

    const questions = await readQuestionUpload(request);
    const codes = questions.map((question) => question.code);
    const existing = await prisma.problem.findMany({
      where: { contestId: id },
      select: { code: true },
    });
    const existingCodes = new Set(existing.map(({ code }) => code.toUpperCase()));
    const duplicates = codes.filter((code) => existingCodes.has(code));
    if (duplicates.length) {
      return Response.json({ error: `These question codes already exist: ${duplicates.join(", ")}. Use new codes to import.` }, { status: 409 });
    }

    const saved = await prisma.contest.update({
      where: { id },
      data: {
        problems: {
          create: questions.map(({ testCases, ...question }) => ({
            ...question,
            name: question.title,
            score: question.maxScore,
            testCases: { create: testCases },
          })),
        },
      },
      select: {
        problems: { where: { code: { in: codes } }, orderBy: { code: "asc" }, include: { testCases: { orderBy: { createdAt: "asc" } } } },
      },
    });
    return Response.json({ problems: saved.problems }, { status: 201 });
  } catch (error) {
    return mutationError(error);
  }
}

export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const denied = await checkContestAccess(id);
    if (denied) return denied;

    const body: unknown = await request.json().catch(() => null);
    if (!body || typeof body !== "object" || !("problemId" in body) || typeof body.problemId !== "string" ||
      !("kind" in body) || !("values" in body)) {
      throw new QuestionInputError("A question and its edited fields are required.");
    }

    const where = { id: body.problemId, contestId: id };
    const include = { testCases: { orderBy: { createdAt: "asc" } } } as const;
    if (body.kind === "question") {
      const question = questionValues(body.values);
      const problem = await prisma.problem.update({
        where,
        data: { ...question, name: question.title, score: question.maxScore },
        include,
      });
      return Response.json({ problems: [problem] });
    }
    if (body.kind === "testCase") {
      const testCase = testCaseValues(body.values);
      const caseId = "caseId" in body ? body.caseId : undefined;
      if (caseId !== undefined && (typeof caseId !== "string" || !caseId)) {
        throw new QuestionInputError("Select a valid test case to edit.");
      }
      const problem = await prisma.problem.update({
        where,
        data: { testCases: caseId ? { update: { where: { id: caseId }, data: testCase } } : { create: testCase } },
        include,
      });
      return Response.json({ problems: [problem] }, { status: caseId ? 200 : 201 });
    }
    throw new QuestionInputError("Choose a valid question action.");
  } catch (error) {
    return mutationError(error);
  }
}
