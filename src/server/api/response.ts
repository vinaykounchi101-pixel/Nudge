import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, ValidationError } from "@/lib/errors";
import { logger } from "@/lib/logger";

export async function parseJsonBody(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON.");
  }
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export function okResponse<T>(data: T, status = 200): NextResponse<T> {
  return NextResponse.json(data, { status });
}

export function errorResponse(
  code: string,
  message: string,
  status: number,
  details?: unknown,
): NextResponse<ApiErrorBody> {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status },
  );
}

export async function handleRoute<T extends Response = NextResponse<unknown>>(
  handler: (requestId: string) => Promise<T>,
): Promise<T | NextResponse<ApiErrorBody>> {
  const requestId = crypto.randomUUID();

  try {
    const response = await handler(requestId);
    response.headers.set("x-request-id", requestId);
    return response;
  } catch (err) {
    if (err instanceof AppError) {
      const response = errorResponse(
        err.code,
        err.message,
        err.statusCode,
        err.details,
      );
      response.headers.set("x-request-id", requestId);
      return response;
    }

    if (err instanceof ZodError) {
      const response = errorResponse(
        "VALIDATION_ERROR",
        "Request validation failed.",
        400,
        err.flatten().fieldErrors,
      );
      response.headers.set("x-request-id", requestId);
      return response;
    }

    logger.error("Unhandled route error", {
      requestId,
      errorName: err instanceof Error ? err.name : "UnknownError",
    });

    const response = errorResponse(
      "INTERNAL",
      "An unexpected error occurred.",
      500,
    );
    response.headers.set("x-request-id", requestId);
    return response;
  }
}
