import { describe, expect, it } from "vitest";
import { z } from "zod";
import { ValidationError } from "@/lib/errors";
import { errorResponse, handleRoute, okResponse } from "@/server/api/response";

describe("HTTP response helpers", () => {
  it("creates structured ok and error responses", async () => {
    const ok = okResponse({ status: "ok" }, 201);
    expect(ok.status).toBe(201);
    expect(await ok.json()).toEqual({ status: "ok" });

    const err = errorResponse("NOT_FOUND", "Missing", 404);
    expect(err.status).toBe(404);
    expect(await err.json()).toEqual({
      error: { code: "NOT_FOUND", message: "Missing" },
    });
  });

  it("maps AppError, ZodError, and unknown errors safely with x-request-id", async () => {
    const appErrRes = await handleRoute(async () => {
      throw new ValidationError("Bad input", { title: ["Required"] });
    });
    expect(appErrRes.status).toBe(400);
    expect(appErrRes.headers.get("x-request-id")).toBeTruthy();
    expect(await appErrRes.json()).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Bad input",
        details: { title: ["Required"] },
      },
    });

    const zodErrRes = await handleRoute(async () => {
      z.object({ title: z.string().min(1) }).parse({ title: "" });
      return okResponse({});
    });
    expect(zodErrRes.status).toBe(400);

    const internalRes = await handleRoute(async () => {
      throw new Error("Sensitive DB connection string leak");
    });
    expect(internalRes.status).toBe(500);
    const body = await internalRes.json();
    expect(body).toEqual({
      error: {
        code: "INTERNAL",
        message: "An unexpected error occurred.",
      },
    });
  });
});
