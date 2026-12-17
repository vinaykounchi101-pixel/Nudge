import { z, type ZodTypeAny } from "zod";

function emptyStringToUndefined<T extends ZodTypeAny>(schema: T) {
  return z.preprocess(
    (value) =>
      typeof value === "string" && value.trim() === "" ? undefined : value,
    schema,
  );
}

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  NUDGE_DB_TARGET: z.enum(["public", "nudge_test"]).optional(),
  DATABASE_URL: z.string().min(1).optional(),
  DATABASE_URL_TEST: z.string().min(1).optional(),
  AI_PROVIDER: z.string().min(1).default("gemini"),
  AI_MODEL: emptyStringToUndefined(z.string().min(1).optional()).transform(
    (value) => value ?? "",
  ),
  AI_TRANSCRIPTION_MODEL: emptyStringToUndefined(
    z.string().min(1).optional(),
  ).transform((value) => value ?? ""),
  AI_TTS_MODEL: emptyStringToUndefined(z.string().min(1).optional()).transform(
    (value) => value ?? "",
  ),
  GOOGLE_GENERATIVE_AI_API_KEY: emptyStringToUndefined(
    z.string().min(1).optional(),
  ),
  GEMINI_API_KEY: emptyStringToUndefined(z.string().min(1).optional()),
  AI_REQUEST_TIMEOUT_MS: z.coerce
    .number()
    .int()
    .positive()
    .max(120000)
    .default(30000),
  AI_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  PENDING_ACTION_TTL_MINUTES: z.coerce
    .number()
    .int()
    .positive()
    .max(1440)
    .default(10),
  APP_TIMEZONE: z.string().min(1).default("Asia/Kolkata"),
  MAX_AGENT_STEPS: z.coerce.number().int().positive().max(50).default(8),
  MAX_HISTORY_MESSAGES: z.coerce.number().int().positive().max(200).default(30),
  MAX_OUTPUT_TOKENS: z.coerce
    .number()
    .int()
    .positive()
    .max(32768)
    .default(1024),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

export function resetServerEnvCacheForTest(): void {
  cachedEnv = null;
}
