import { NextResponse } from "next/server";
import type { ApiResponse } from "@/types";

export function apiSuccess<T>(data: T, status = 200) {
  const body: ApiResponse<T> = { success: true, data };
  return NextResponse.json(body, { status });
}

export function apiError(message: string, status = 400) {
  const body: ApiResponse = { success: false, error: message };
  return NextResponse.json(body, { status });
}

export function apiNotImplemented(feature: string) {
  return apiError(`${feature} is not implemented yet.`, 501);
}
