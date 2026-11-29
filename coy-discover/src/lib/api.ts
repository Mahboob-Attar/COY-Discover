import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./errors";
import type { ApiFailure, ApiSuccess } from "@/types/api";

const noStore = { "Cache-Control": "no-store" };

export function ok<T>(data: T, init?: { status?: number; meta?: Record<string, unknown> }) {
  const body: ApiSuccess<T> = { success: true, data, ...(init?.meta ? { meta: init.meta } : {}) };
  return NextResponse.json(body, { status: init?.status ?? 200, headers: noStore });
}

export function fail(code: string, message: string, status: number) {
  const body: ApiFailure = { success: false, error: { code, message } };
  return NextResponse.json(body, { status, headers: noStore });
}

/** Maps any thrown value to a safe JSON response. Internals are logged, never returned. */
export function handleError(error: unknown) {
  if (error instanceof AppError) {
    return fail(error.code, error.message, error.status);
  }
  if (error instanceof ZodError) {
    const message = error.issues.map((issue) => issue.message).join("; ");
    return fail("VALIDATION_ERROR", message, 400);
  }
  console.error("[api] unexpected error", error);
  return fail("INTERNAL_ERROR", "Something went wrong. Please try again.", 500);
}
