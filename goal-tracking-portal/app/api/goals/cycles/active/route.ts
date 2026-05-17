import { apiSuccess } from "@/lib/api";
import { requireSession } from "@/lib/api-auth";
import { getActiveCycle } from "@/services/goal-sheet.service";

export async function GET() {
  const { error } = await requireSession();
  if (error) return error;

  const cycle = await getActiveCycle();
  return apiSuccess(cycle);
}
