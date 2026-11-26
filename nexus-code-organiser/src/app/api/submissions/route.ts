import { checkContestAccess } from "@/lib/contestAccess";
import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const contestId = searchParams.get("contestId") ?? "";
    const denied = await checkContestAccess(contestId);
    if (denied) return denied;

    const submissions = await prisma.submission.findMany({
      where: { contestId },
      include: {
        user: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const formatted = submissions.map((s) => {
      const derivedUserId = s.userId || (s.userName ? `u-${s.userName.toLowerCase().replace(/[^a-z0-9]/g, "")}` : "mock_user_id");
      return {
        id: s.id,
        userId: derivedUserId,
        userName: s.userName || s.user?.name || "Participant",
        userEmail: s.user?.email || `${(s.userName || "participant").toLowerCase().replace(/[^a-z0-9]/g, "")}@softwarewing.org`,
        contestId: s.contestId,
        problemId: s.problemId,
        problemCode: s.problemCode || "A",
        status: s.verdict || s.status || "Pending",
        verdict: s.verdict || s.status || "Pending",
        scoreAwarded: s.scoreAwarded ?? s.score ?? 0,
        score: s.score ?? s.scoreAwarded ?? 0,
        timestamp: s.timestamp ? new Date(s.timestamp).getTime() : Date.now(),
        timeFormatted: s.timeFormatted || new Date().toLocaleTimeString(),
        language: s.language || "Python 3.11",
        execTimeMs: s.execTimeMs || 0,
        sourceCode: s.sourceCode || "",
      };
    });

    return NextResponse.json(formatted);
  } catch (error: any) {
    console.error("Error fetching submissions:", error);
    return NextResponse.json([]);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, userName, contestId, problemId, problemCode, status, verdict, scoreAwarded, score, timestamp, timeFormatted, language, execTimeMs, sourceCode } = body;

    const denied = await checkContestAccess(contestId);
    if (denied) return denied;
    const finalVerdict = verdict || status || "Pending";
    const finalScore = Number(scoreAwarded ?? score ?? 0);

    let validUserId: string | null = null;
    if (userId && userId !== "mock_user_id") {
      const userExists = await prisma.user.findUnique({ where: { id: userId } });
      if (userExists) validUserId = userId;
    }

    const newSub = await prisma.submission.create({
      data: {
        userId: validUserId,
        userName: userName || "Participant",
        contestId,
        problemId,
        problemCode: problemCode || "A",
        verdict: finalVerdict,
        status: finalVerdict,
        score: finalScore,
        scoreAwarded: finalScore,
        sourceCode: sourceCode || "",
        timestamp: new Date(timestamp || Date.now()),
        timeFormatted: timeFormatted || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        language: language || "Python 3.11",
        execTimeMs: execTimeMs ? Number(execTimeMs) : 0,
      },
    });

    const derivedUserId = newSub.userId || (newSub.userName ? `u-${newSub.userName.toLowerCase().replace(/[^a-z0-9]/g, "")}` : "mock_user_id");

    const formatted = {
      id: newSub.id,
      userId: derivedUserId,
      userName: newSub.userName,
      contestId: newSub.contestId,
      problemId: newSub.problemId,
      problemCode: newSub.problemCode,
      status: newSub.verdict || newSub.status,
      verdict: newSub.verdict || newSub.status,
      scoreAwarded: newSub.scoreAwarded ?? newSub.score,
      score: newSub.score ?? newSub.scoreAwarded,
      timestamp: newSub.timestamp ? new Date(newSub.timestamp).getTime() : Date.now(),
      timeFormatted: newSub.timeFormatted,
      language: newSub.language,
      execTimeMs: newSub.execTimeMs || 0,
      sourceCode: newSub.sourceCode || "",
    };

    return NextResponse.json(formatted, { status: 201 });
  } catch (error: any) {
    console.error("Error creating submission:", error);
    return NextResponse.json({ error: error.message || "Failed to create submission" }, { status: 500 });
  }
}
