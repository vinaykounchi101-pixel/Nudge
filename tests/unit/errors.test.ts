import { describe, expect, it } from "vitest";
import {
  ConflictError,
  ModelUnavailableError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";

describe("AppError hierarchy", () => {
  it("maps standard error classes to expected HTTP status codes", () => {
    expect(new ValidationError().statusCode).toBe(400);
    expect(new NotFoundError().statusCode).toBe(404);
    expect(new ConflictError().statusCode).toBe(409);
    expect(new ModelUnavailableError().statusCode).toBe(503);
  });
});
