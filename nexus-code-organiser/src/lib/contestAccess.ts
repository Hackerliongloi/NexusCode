import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function checkContestAccess(id: unknown) {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email?.toLowerCase();
  if (!email) return Response.json({ error: "Sign in to manage contests." }, { status: 401 });

  if (typeof id !== "string" || !id) return Response.json({ error: "Contest ID is required." }, { status: 400 });
  const contest = await prisma.contest.findUnique({ where: { id }, select: { creatorEmail: true } });
  if (!contest) return Response.json({ error: "Contest not found." }, { status: 404 });
  if (contest.creatorEmail && contest.creatorEmail.toLowerCase() !== email) {
    return Response.json({ error: "Only the contest creator can manage this contest." }, { status: 403 });
  }
}
