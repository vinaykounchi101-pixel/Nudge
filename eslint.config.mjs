import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
import eslintConfigPrettier from "eslint-config-prettier";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname,
});

const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "drizzle/**",
      "docs/todo-agent/**",
      "docs/Nudge_Spatial_Liquid_Glass_Antigravity_Handoff_v2/**",
      "playwright-report/**",
      "test-results/**",
      "next-env.d.ts",
    ],
  },
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: ["src/components/**/*", "src/features/**/*"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/*", "@/lib/db", "@/lib/db/*", "@/agent/*"],
              message:
                "UI components and features must not import server services, repositories, db, or agent internals. Call /api/* instead.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/agent/tools/**/*"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/repositories/*", "@/lib/db", "@/lib/db/*"],
              message:
                "Agent tools must call services only and never import repositories or db directly.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/server/services/**/*"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/agent/*", "@/app/*", "@/components/*", "@/features/*"],
              message:
                "Services must remain agnostic of HTTP, UI, and AI agent layers.",
            },
          ],
        },
      ],
    },
  },
  {
    files: ["src/app/api/**/*"],
    ignores: ["src/app/api/health/route.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/server/repositories/*", "@/lib/db", "@/lib/db/*"],
              message:
                "API routes must call shared services and never bypass them to access repositories or db directly (only /api/health is exempt).",
            },
          ],
        },
      ],
    },
  },
  eslintConfigPrettier,
];

export default eslintConfig;
