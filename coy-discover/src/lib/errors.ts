export type ErrorCode =
  "VALIDATION_ERROR" | "SELF_SWIPE" | "USER_NOT_FOUND" | "ALREADY_SWIPED" | "INTERNAL_ERROR";

const STATUS_BY_CODE: Record<ErrorCode, number> = {
  VALIDATION_ERROR: 400,
  SELF_SWIPE: 400,
  USER_NOT_FOUND: 404,
  ALREADY_SWIPED: 409,
  INTERNAL_ERROR: 500,
};

/** An error that is safe to show to API clients. */
export class AppError extends Error {
  readonly code: ErrorCode;
  readonly status: number;

  constructor(code: ErrorCode, message: string) {
    super(message);
    this.name = "AppError";
    this.code = code;
    this.status = STATUS_BY_CODE[code];
  }
}
