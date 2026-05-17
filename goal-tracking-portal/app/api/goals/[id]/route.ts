import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { updateActiveGoal, UpdateGoalPayload } from "@/services/goals.service";
import { getGoalChangeHistory } from "@/services/audit.service";
import { prisma } from "@/lib/prisma";
import { Role } from "@prisma/client";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { session, error } = await requireSession();
  if (error || !session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const data: UpdateGoalPayload = await request.json();
    
    // Verify hierarchy (is this user allowed to edit this goal?)
    // Users can edit their own goals, managers can edit direct reports' goals, admins can edit any.
    const goal = await prisma.goal.findUnique({
      where: { id },
      include: { goalSheet: { include: { user: true } } },
    });

    if (!goal) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const ownerId = goal.goalSheet.userId;
    const isOwner = session.user.id === ownerId;
    const isManager = goal.goalSheet.user.managerId === session.user.id;
    const isAdmin = session.user.role === Role.ADMIN;

    if (!isOwner && !isManager && !isAdmin) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const ipAddress = request.headers.get("x-forwarded-for") || request.headers.get("remote-addr") || undefined;
    const userAgent = request.headers.get("user-agent") || undefined;

    const updatedGoal = await updateActiveGoal(id, data, {
      userId: session.user.id,
      ipAddress,
      userAgent,
    });

    return NextResponse.json({ success: true, data: updatedGoal });
  } catch (err: unknown) {
    console.error("Failed to update goal:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update goal" },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const { session, error } = await requireSession();
  if (error || !session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const searchParams = request.nextUrl.searchParams;
    if (searchParams.get("history") === "true") {
      const history = await getGoalChangeHistory(id);
      return NextResponse.json({ success: true, data: history });
    }
    
    const goal = await prisma.goal.findUnique({ where: { id } });
    if (!goal) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ success: true, data: goal });
  } catch (err: unknown) {
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
