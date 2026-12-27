import { createHash } from "node:crypto";
import { env } from "../config.js";
import { language, promptVersion } from "../gemini/prompt.js";
import { schemaVersion } from "../shared/analysis.js";

export function cacheKey(notes: string) {
  const input = {
    notes,
    model: env.GEMINI_MODEL,
    maxOutputTokens: env.GEMINI_MAX_OUTPUT_TOKENS,
    language,
    promptVersion,
    schemaVersion,
  };
  const hash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
  return "webinar:study:" + (env.MOCK_AI ? "mock" : "real") + ":" + hash;
}
