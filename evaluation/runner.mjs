import { readFileSync } from "node:fs";
import dotenv from "dotenv";
import { z } from "zod";

const live = process.argv.includes("--live");
dotenv.config({ quiet: true });
if (live && !process.env.GEMINI_API_KEY?.trim()) {
  throw Error("GEMINI_API_KEY is required for live evaluation.");
}
process.env.MOCK_AI = live ? "false" : "true";
const { env } = await import("../dist/config.js");
const { GoogleGenAI } = await import("@google/genai");
const client = live ? new GoogleGenAI({ apiKey: env.GEMINI_API_KEY }) : null;
const answerSchema = z.strictObject({ answerIndex: z.int().min(0).max(2) });
const dataset = JSON.parse(
  readFileSync(new URL("./dataset.json", import.meta.url), "utf8"),
);
let valid = 0;
let correct = 0;
let elapsed = 0;
let tokens = 0;
let usageComplete = true;
const results = [];

for (const [index, item] of dataset.entries()) {
  const start = performance.now();
  try {
    let raw;
    let usage;
    if (client) {
      const response = await client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: JSON.stringify({
          question: item.question,
          options: item.options,
        }),
        config: {
          systemInstruction:
            "Answer the multiple-choice question. Return the zero-based index of the correct option.",
          responseMimeType: "application/json",
          responseJsonSchema: z.toJSONSchema(answerSchema, {
            target: "draft-7",
          }),
          abortSignal: AbortSignal.timeout(env.GEMINI_TIMEOUT_MS),
        },
      });
      raw = response.text;
      usage = response.usageMetadata?.totalTokenCount;
    } else {
      // A deterministic baseline for testing the runner, independent of the answer key.
      raw = JSON.stringify({ answerIndex: index % 2 });
    }
    if (typeof usage === "number") tokens += usage;
    else usageComplete = false;
    const { answerIndex } = answerSchema.parse(JSON.parse(raw));
    valid++;
    const matched = answerIndex === item.correctIndex;
    if (matched) correct++;
    results.push({ question: item.question, expected: item.answer, matched });
  } catch (error) {
    usageComplete = false;
    results.push({ question: item.question, error: error.message });
  }
  elapsed += performance.now() - start;
}
console.table(results);
console.log("Mode:", live ? "live" : "mock baseline");
console.log("Total Questions:", dataset.length);
console.log("Valid JSON:", valid + "/" + dataset.length);
console.log("Correct Answers:", correct + "/" + dataset.length);
console.log("Accuracy:", ((100 * correct) / dataset.length).toFixed(1) + "%");
console.log("Average Latency:", (elapsed / dataset.length).toFixed(1) + "ms");
console.log("Total Tokens:", usageComplete ? tokens : "Unavailable");
