import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ quiet: true });
const positive = z.coerce.number().int().positive();
const config = z
  .object({
    MOCK_AI: z
      .enum(["true", "false"])
      .default("true")
      .transform((v) => v === "true"),
    GEMINI_API_KEY: z.string().trim().optional(),
    GEMINI_MODEL: z.string().trim().min(1).default("gemini-3.8-flash"),
    GEMINI_TIMEOUT_MS: positive.max(300000).default(20000),
    GEMINI_MAX_OUTPUT_TOKENS: positive.default(2048),
    CACHE_TTL_SECONDS: positive.default(60),
    REDIS_URL: z
      .url({ protocol: /^rediss?$/ })
      .default("redis://127.0.0.1:6379"),
    PORT: positive.max(65535).default(3000),
  })
  .refine((c) => c.MOCK_AI || !!c.GEMINI_API_KEY);
const parsed = config.safeParse(process.env);
if (!parsed.success)
  throw Error(
    "Invalid environment. Check .env.example and GEMINI_API_KEY in real mode.",
  );
export const env = parsed.data;
