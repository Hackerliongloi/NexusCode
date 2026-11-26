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

    const participants = await prisma.contestParticipant.findMany({
      where: { contestId },
      include: {
        user: true,
      },
      orderBy: {
        joinedAt: "asc",
      },
    });

    const formatted = participants.map((p) => ({
      id: p.user.id,
      name: p.user.name || "Participant",
      email: p.user.email || `${(p.user.name || "participant").toLowerCase().replace(/[^a-z0-9]/g, "")}@softwarewing.org`,
      role: p.user.role || "PARTICIPANT",
      joinedAt: p.joinedAt,
    }));

    return NextResponse.json(formatted);
  } catch (error: any) {
    console.error("Error fetching participants:", error);
    return NextResponse.json([]);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { contestId, userId, name, email } = body;

    if (!contestId) {
      return NextResponse.json({ error: "contestId is required" }, { status: 400 });
    }

    const denied = await checkContestAccess(contestId);
    if (denied) return denied;
    const participantName = typeof name === "string" && name.trim() ? name.trim() : "Participant";
    const providedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const existingUser = userId ? await prisma.user.findUnique({ where: { id: userId } }) : null;
    const derivedEmail = providedEmail || existingUser?.email ||
      `${participantName.toLowerCase().replace(/[^a-z0-9]/g, "")}@softwarewing.org`;

    const user = await prisma.user.upsert({
      where: { email: derivedEmail },
      update: { name: participantName },
      create: { id: existingUser ? undefined : userId, name: participantName, email: derivedEmail, role: "PARTICIPANT" },
    });

    // Link to contest in ContestParticipant table
    const enrollment = await prisma.contestParticipant.upsert({
      where: {
        userId_contestId: {
          userId: user.id,
          contestId: contestId,
        },
      },
      update: {},
      create: {
        userId: user.id,
        contestId: contestId,
      },
    });

    // Update totalParticipants count on Contest
    const count = await prisma.contestParticipant.count({ where: { contestId } });
    await prisma.contest.update({
      where: { id: contestId },
      data: { totalParticipants: count },
    });

    return NextResponse.json({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      joinedAt: enrollment.joinedAt,
    }, { status: 201 });
  } catch (error: any) {
    console.error("Error registering participant:", error);
    return NextResponse.json({ error: error.message || "Failed to register participant" }, { status: 500 });
  }
}
