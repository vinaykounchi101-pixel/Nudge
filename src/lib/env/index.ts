import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATABASE_URL: z.string().min(1).optional(),
  DATABASE_URL_TEST: z.string().min(1).optional(),
  AI_PROVIDER: z.string().min(1).default("gemini"),
  AI_MODEL: z.string().default(""),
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
