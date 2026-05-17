import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/api-auth";
import { getAuditLogs, AuditFilters } from "@/services/audit.service";
import { Role, AuditAction } from "@prisma/client";

export async function GET(request: NextRequest) {
  const { session, error } = await requireSession([Role.ADMIN]);
  if (error || !session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "50");

    const filters: AuditFilters = {};
    const entityType = searchParams.get("entityType");
    if (entityType) filters.entityType = entityType;

    const action = searchParams.get("action");
    if (action) filters.action = action as AuditAction;

    const userId = searchParams.get("userId");
    if (userId) filters.userId = userId;

    const startDate = searchParams.get("startDate");
    if (startDate) filters.startDate = new Date(startDate);

    const endDate = searchParams.get("endDate");
    if (endDate) filters.endDate = new Date(endDate);

    const result = await getAuditLogs(filters, page, pageSize);

    return NextResponse.json({ success: true, data: result });
  } catch (err: unknown) {
    console.error("Failed to fetch audit logs:", err);
    return NextResponse.json({ error: "Internal Error" }, { status: 500 });
  }
}
