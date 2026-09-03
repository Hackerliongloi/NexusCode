import { NextResponse } from "next/server";
import { prisma } from "../../../lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth/[...nextauth]/route";
import { getContestStatus } from "../../../types/contest";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const contests = await prisma.contest.findMany({
      include: {
        problems: {
          include: {
            testCases: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const formatted = contests.map((c) => {
      const computedStatus = getContestStatus(c.startTime, c.endTime, c.status as any);

      return {
        id: c.id,
        title: c.title || c.name,
        name: c.name || c.title,
        code: c.code,
        status: computedStatus,
        startTime: c.startTime.toISOString(),
        endTime: c.endTime.toISOString(),
        durationMinutes: c.durationMinutes,
        durationFormatted: c.durationFormatted,
        totalParticipants: c.totalParticipants,
        description: c.description,
        creatorEmail: c.creatorEmail,
        creatorId: c.creatorId,
        problems: c.problems.map((p) => ({
          id: p.id,
          contestId: p.contestId,
          code: p.code,
          title: p.title || p.name,
          name: p.name || p.title,
          score: p.score || p.maxScore,
          maxScore: p.maxScore || p.score,
          timeLimit: p.timeLimit,
          memoryLimit: p.memoryLimit,
          description: p.description || "",
          testCases: p.testCases.map((tc) => ({
            id: tc.id,
            input: tc.input,
            expectedOutput: tc.expectedOutput,
            explanation: tc.explanation || undefined,
            isHidden: tc.isHidden,
          })),
        })),
      };
    });

    return NextResponse.json(formatted);
  } catch (error) {
    console.error("Error fetching contests:", error);
    return NextResponse.json([]);
  }
}

function generateRandomContestCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let randomPart = "";
  for (let i = 0; i < 5; i++) {
    randomPart += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `SW-${randomPart}`;
}

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);

    const body = await req.json();
    const { title, code, status, startTime, endTime, durationMinutes, durationFormatted: reqDurationFormatted, description, problems } = body;

    if (!title) {
      return NextResponse.json({ error: "Title is required" }, { status: 400 });
    }

    // Ensure unique system-generated contest code
    let finalCode = code?.trim() || generateRandomContestCode();
    let existingContest = await prisma.contest.findUnique({ where: { code: finalCode } });
    while (existingContest) {
      finalCode = generateRandomContestCode();
      existingContest = await prisma.contest.findUnique({ where: { code: finalCode } });
    }

    const contestTitle = title.trim();
    const startObj = new Date(startTime);
    const endObj = new Date(endTime);

    // Calculate duration in minutes (use explicitly provided durationMinutes or fallback to window length)
    const windowMinutes = Math.max(1, Math.round((endObj.getTime() - startObj.getTime()) / (1000 * 60)));
    const finalDurationMinutes = (typeof durationMinutes === "number" && durationMinutes > 0)
      ? durationMinutes
      : windowMinutes;

    const hours = Math.floor(finalDurationMinutes / 60);
    const mins = finalDurationMinutes % 60;
    
    let durationFormatted = reqDurationFormatted || "";
    if (!durationFormatted) {
      if (hours > 0 && mins > 0) {
        durationFormatted = `${hours} hr ${mins} mins`;
      } else if (hours > 0) {
        durationFormatted = `${hours} ${hours === 1 ? "hour" : "hours"}`;
      } else {
        durationFormatted = `${mins} minutes`;
      }
    }

    // Look up logged-in user in User Database to link creatorId relation
    let creatorId: string | null = null;
    const userEmail = session?.user?.email || null;
    if (userEmail) {
      const userObj = await prisma.user.findUnique({
        where: { email: userEmail },
      });
      if (userObj) {
        creatorId = userObj.id;
      }
    }

    const computedStatus = getContestStatus(startObj, endObj, status);

    const newContest = await prisma.contest.create({
      data: {
        title: contestTitle,
        name: contestTitle,
        code: finalCode,
        status: computedStatus,
        startTime: startObj,
        endTime: endObj,
        durationMinutes: finalDurationMinutes,
        durationFormatted: durationFormatted,
        description: description || "",
        creatorEmail: userEmail,
        creatorId: creatorId,
        totalParticipants: 0,
        problems: {
          create: (problems || []).map((p: any) => ({
            code: p.code,
            title: p.title || `Problem ${p.code}`,
            name: p.title || `Problem ${p.code}`,
            score: Number(p.score) || 100,
            maxScore: Number(p.score) || 100,
            timeLimit: typeof p.timeLimit === "number" ? p.timeLimit : parseFloat(p.timeLimit) || 1.0,
            memoryLimit: typeof p.memoryLimit === "number" ? p.memoryLimit : parseInt(p.memoryLimit) || 256,
            description: p.description || "",
            testCases: {
              create: (p.testCases || []).map((tc: any) => ({
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                explanation: tc.explanation || null,
                isHidden: Boolean(tc.isHidden),
              })),
            },
          })),
        },
      },
      include: {
        problems: {
          include: {
            testCases: true,
          },
        },
      },
    });

    const formatted = {
      id: newContest.id,
      title: newContest.title || newContest.name,
      name: newContest.name || newContest.title,
      code: newContest.code,
      status: computedStatus,
      startTime: newContest.startTime.toISOString(),
      endTime: newContest.endTime.toISOString(),
      durationMinutes: newContest.durationMinutes,
      durationFormatted: newContest.durationFormatted,
      totalParticipants: newContest.totalParticipants,
      description: newContest.description,
      creatorEmail: newContest.creatorEmail,
      creatorId: newContest.creatorId,
      problems: newContest.problems.map((p) => ({
        id: p.id,
        contestId: p.contestId,
        code: p.code,
        title: p.title || p.name,
        name: p.name || p.title,
        score: p.score || p.maxScore,
        maxScore: p.maxScore || p.score,
        timeLimit: p.timeLimit,
        memoryLimit: p.memoryLimit,
        description: p.description || "",
        testCases: p.testCases.map((tc) => ({
          id: tc.id,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          explanation: tc.explanation || undefined,
          isHidden: tc.isHidden,
        })),
      })),
    };

    return NextResponse.json(formatted, { status: 201 });
  } catch (error: any) {
    console.error("Error creating contest in DB:", error);
    return NextResponse.json({ error: error.message || "Failed to create contest" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "Contest ID is required" }, { status: 400 });
    }

    await prisma.contest.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "Contest deleted successfully" });
  } catch (error: any) {
    console.error("Error deleting contest:", error);
    return NextResponse.json({ error: error.message || "Failed to delete contest" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const { id, title, code, status, startTime, endTime, durationMinutes, durationFormatted: reqDurationFormatted, description, problems } = body;

    if (!id) {
      return NextResponse.json({ error: "Contest ID is required for editing" }, { status: 400 });
    }

    const contestTitle = (title || "").trim();
    if (!contestTitle) {
      return NextResponse.json({ error: "Contest title cannot be empty" }, { status: 400 });
    }

    const startObj = new Date(startTime);
    const endObj = new Date(endTime);
    const nowMs = Date.now();

    if (isNaN(startObj.getTime()) || isNaN(endObj.getTime())) {
      return NextResponse.json({ error: "Invalid start or end date format" }, { status: 400 });
    }

    // Edge Case: End time must be strictly after start time
    if (endObj.getTime() <= startObj.getTime()) {
      return NextResponse.json({ error: "End time must be after the start time." }, { status: 400 });
    }

    const computedStatus = getContestStatus(startObj, endObj, status);

    // Edge Case: Start time cannot be set in the past for an upcoming contest
    if (computedStatus === "UPCOMING" && startObj.getTime() < nowMs - 60000) {
      return NextResponse.json({ error: "Start time cannot be set in the past for an upcoming contest." }, { status: 400 });
    }

    // Check if contest already exists in DB by ID or Code
    let targetContest = await prisma.contest.findFirst({
      where: {
        OR: [{ id }, { code: code || "" }],
      },
    });

    // Calculate duration in minutes (preserve existing durationMinutes when updating contest timings)
    const windowMinutes = Math.max(1, Math.round((endObj.getTime() - startObj.getTime()) / (1000 * 60)));
    let finalDurationMinutes: number;
    if (typeof durationMinutes === "number" && durationMinutes > 0) {
      finalDurationMinutes = durationMinutes;
    } else if (targetContest?.durationMinutes && targetContest.durationMinutes > 0) {
      finalDurationMinutes = targetContest.durationMinutes;
    } else {
      finalDurationMinutes = windowMinutes;
    }

    const hours = Math.floor(finalDurationMinutes / 60);
    const mins = finalDurationMinutes % 60;
    
    let durationFormatted = reqDurationFormatted || "";
    if (!durationFormatted) {
      if (hours > 0 && mins > 0) {
        durationFormatted = `${hours} hr ${mins} mins`;
      } else if (hours > 0) {
        durationFormatted = `${hours} ${hours === 1 ? "hour" : "hours"}`;
      } else {
        durationFormatted = `${mins} minutes`;
      }
    }

    let updatedContest;

    const problemsData = (problems || []).map((p: any) => ({
      code: p.code,
      title: p.title || `Problem ${p.code}`,
      name: p.title || `Problem ${p.code}`,
      score: Number(p.score) || 100,
      maxScore: Number(p.score) || 100,
      timeLimit: typeof p.timeLimit === "number" ? p.timeLimit : parseFloat(p.timeLimit) || 1.0,
      memoryLimit: typeof p.memoryLimit === "number" ? p.memoryLimit : parseInt(p.memoryLimit) || 256,
      description: p.description || "",
      testCases: {
        create: (p.testCases || []).map((tc: any) => ({
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          explanation: tc.explanation || null,
          isHidden: Boolean(tc.isHidden),
        })),
      },
    }));

    if (targetContest) {
      // 1. Delete existing problems for this contest to recreate clean problem list
      await prisma.problem.deleteMany({
        where: { contestId: targetContest.id },
      });

      // 2. Update existing contest record
      updatedContest = await prisma.contest.update({
        where: { id: targetContest.id },
        data: {
          title: contestTitle,
          name: contestTitle,
          code: code || targetContest.code,
          status: computedStatus,
          startTime: startObj,
          endTime: endObj,
          durationMinutes: finalDurationMinutes,
          durationFormatted: durationFormatted,
          description: description ?? "",
          problems: {
            create: problemsData,
          },
        },
        include: {
          problems: {
            include: {
              testCases: true,
            },
          },
        },
      });
    } else {
      // Create contest in DB if it was previously an in-memory/mock contest
      updatedContest = await prisma.contest.create({
        data: {
          id: id,
          title: contestTitle,
          name: contestTitle,
          code: code || "SW-" + Math.random().toString(36).substring(2, 7).toUpperCase(),
          status: computedStatus,
          startTime: startObj,
          endTime: endObj,
          durationMinutes: finalDurationMinutes,
          durationFormatted: durationFormatted,
          description: description ?? "",
          totalParticipants: 0,
          problems: {
            create: problemsData,
          },
        },
        include: {
          problems: {
            include: {
              testCases: true,
            },
          },
        },
      });
    }

    const formatted = {
      id: updatedContest.id,
      title: updatedContest.title || updatedContest.name,
      name: updatedContest.name || updatedContest.title,
      code: updatedContest.code,
      status: computedStatus,
      startTime: updatedContest.startTime.toISOString(),
      endTime: updatedContest.endTime.toISOString(),
      durationMinutes: updatedContest.durationMinutes,
      durationFormatted: updatedContest.durationFormatted,
      totalParticipants: updatedContest.totalParticipants,
      description: updatedContest.description,
      creatorEmail: updatedContest.creatorEmail,
      creatorId: updatedContest.creatorId,
      problems: updatedContest.problems.map((p) => ({
        id: p.id,
        contestId: p.contestId,
        code: p.code,
        title: p.title || p.name,
        name: p.name || p.title,
        score: p.score || p.maxScore,
        maxScore: p.maxScore || p.score,
        timeLimit: p.timeLimit,
        memoryLimit: p.memoryLimit,
        description: p.description || "",
        testCases: p.testCases.map((tc) => ({
          id: tc.id,
          input: tc.input,
          expectedOutput: tc.expectedOutput,
          explanation: tc.explanation || undefined,
          isHidden: tc.isHidden,
        })),
      })),
    };

    return NextResponse.json(formatted);
  } catch (error: any) {
    console.error("Error updating contest in DB:", error);
    return NextResponse.json({ error: error.message || "Failed to update contest" }, { status: 500 });
  }
}
