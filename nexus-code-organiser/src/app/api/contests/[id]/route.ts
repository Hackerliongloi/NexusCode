import { checkContestAccess } from "@/lib/contestAccess";
import { NextResponse } from "next/server";
import { prisma } from "../../../../lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: "Contest ID is required" }, { status: 400 });
    }

    const denied = await checkContestAccess(id);
    if (denied) return denied;
    await prisma.contest.delete({
      where: { id },
    });

    return NextResponse.json({ success: true, message: "Contest deleted successfully" });
  } catch (error: any) {
    console.error("Error deleting contest:", error);
    return NextResponse.json({ error: error.message || "Failed to delete contest" }, { status: 500 });
  }
}
