import type { ApiResponse } from "@/types/api";

export async function read<T>(
  response: Response,
): Promise<{ status: number; body: ApiResponse<T> }> {
  return { status: response.status, body: (await response.json()) as ApiResponse<T> };
}

export function jsonRequest(path: string, method: string, body?: unknown): Request {
  return new Request(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function rawRequest(path: string, method: string, body: string): Request {
  return new Request(`http://localhost${path}`, { method, body });
}
