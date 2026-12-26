"use strict";

require("dotenv").config();
const { z } = require("zod");

/**
 * Validate process.env once at boot. A missing or malformed required variable
 * stops the process before it can half-start.
 */
const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_ORIGIN: z.string().default("http://localhost:5173"),
  TRUST_PROXY: z.coerce.number().int().min(0).max(10).default(1),

  MONGO_URI: z.string().min(1, "MONGO_URI is required"),

  JWT_ACCESS_SECRET: z.string().min(16, "JWT_ACCESS_SECRET must be >= 16 chars"),
  JWT_REFRESH_SECRET: z.string().min(16, "JWT_REFRESH_SECRET must be >= 16 chars"),
  ACCESS_TOKEN_TTL: z.string().default("15m"),
  REFRESH_TOKEN_TTL: z.string().default("30d"),
  COOKIE_DOMAIN: z.string().optional().default(""),
  COOKIE_SECURE: z
    .string()
    .default("false")
    .transform((v) => v === "true"),

  ALLOW_REGISTRATION: z
    .string()
    .default("true")
    .transform((v) => v === "true"),
  OWNER_EMAIL: z.string().email().optional().or(z.literal("")),
  OWNER_PASSWORD: z.string().optional(),
  OWNER_NAME: z.string().optional(),

  VAULT_PEPPER: z.string().min(16).default("dev-only-vault-pepper-change-me"),
  INTEGRATION_KEY: z.string().min(16).default("dev-only-integration-key-change"),

  AI_PROVIDER: z.enum(["anthropic", "openai", "gemini"]).default("anthropic"),
  AI_API_KEY: z.string().optional().default(""),
  // Leave blank to use the provider's sensible default model.
  AI_MODEL: z.string().optional().default(""),

  GOOGLE_CLIENT_ID: z.string().optional().default(""),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(""),
  GOOGLE_REDIRECT_URI: z.string().optional().default(""),
  GITHUB_CLIENT_ID: z.string().optional().default(""),
  GITHUB_CLIENT_SECRET: z.string().optional().default(""),

  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(300),

  STORAGE_DRIVER: z.enum(["local", "s3", "gcs"]).default("local"),
  UPLOAD_DIR: z.string().default("uploads"),
  MAX_UPLOAD_MB: z.coerce.number().int().positive().default(25),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  // eslint-disable-next-line no-console
  console.error("\n✖ Invalid environment configuration:\n");
  for (const issue of parsed.error.issues) {
    // eslint-disable-next-line no-console
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  console.error("\nCopy BE/.env.example to BE/.env and fill it in.\n");
  process.exit(1);
}

const env = parsed.data;

env.isProd = env.NODE_ENV === "production";
env.isDev = env.NODE_ENV === "development";
env.isTest = env.NODE_ENV === "test";
env.corsOrigins = env.CLIENT_ORIGIN.split(",").map((s) => s.trim()).filter(Boolean);

module.exports = env;
