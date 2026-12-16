export type ErrorCode =
  | "VALIDATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "RATE_LIMITED"
  | "MODEL_UNAVAILABLE"
  | "INTERNAL";

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(
    code: ErrorCode,
    message: string,
    statusCode: number,
    details?: unknown,
  ) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export class ValidationError extends AppError {
  constructor(message = "Invalid input.", details?: unknown) {
    super("VALIDATION_ERROR", message, 400, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found.") {
    super("NOT_FOUND", message, 404);
  }
}

export class ConflictError extends AppError {
  constructor(message = "Operation conflicts with current state.") {
    super("CONFLICT", message, 409);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = "Operation is not permitted.") {
    super("FORBIDDEN", message, 403);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Rate limit exceeded. Please try again shortly.") {
    super("RATE_LIMITED", message, 429);
  }
}

export class ModelUnavailableError extends AppError {
  constructor(message = "AI service is temporarily unavailable.") {
    super("MODEL_UNAVAILABLE", message, 503);
  }
}
