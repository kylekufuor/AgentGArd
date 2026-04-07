import type { Response } from "express";

interface ApiError {
  status: number;
  code: string;
  message: string;
}

export function sendError(res: Response, error: ApiError): void {
  res.status(error.status).json({
    error: {
      code: error.code,
      message: error.message,
    },
  });
}

export const ERRORS = {
  INVALID_INPUT: (msg = "Missing or oversized input") =>
    ({ status: 400, code: "INVALID_INPUT", message: msg }) as ApiError,
  UNAUTHORIZED: (msg = "Invalid or missing API key") =>
    ({ status: 401, code: "UNAUTHORIZED", message: msg }) as ApiError,
  QUOTA_EXCEEDED: (msg = "Scan quota exceeded for current billing period") =>
    ({ status: 402, code: "QUOTA_EXCEEDED", message: msg }) as ApiError,
  VALIDATION_ERROR: (msg = "Invalid request body") =>
    ({ status: 422, code: "VALIDATION_ERROR", message: msg }) as ApiError,
  RATE_LIMITED: (msg = "Too many requests") =>
    ({ status: 429, code: "RATE_LIMITED", message: msg }) as ApiError,
  INTERNAL_ERROR: () =>
    ({ status: 500, code: "INTERNAL_ERROR", message: "An internal error occurred" }) as ApiError,
} as const;
