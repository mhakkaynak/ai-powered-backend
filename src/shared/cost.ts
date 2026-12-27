import { readFileSync } from "node:fs";
import { z } from "zod";

const price = z.object({
  inputUsdPerMillion: z.number().nonnegative(),
  outputUsdPerMillion: z.number().nonnegative(),
  thinkingUsdPerMillion: z.number().nonnegative(),
});
const prices = z.record(z.string(), price);

export function estimateCost(model: string, usage: unknown): number | null {
  const parsed = z
    .object({
      promptTokenCount: z.int().nonnegative(),
      candidatesTokenCount: z.int().nonnegative(),
      thoughtsTokenCount: z.int().nonnegative().optional(),
      totalTokenCount: z.int().nonnegative(),
      cachedContentTokenCount: z.int().nonnegative().optional(),
      toolUsePromptTokenCount: z.int().nonnegative().optional(),
    })
    .safeParse(usage);
  if (!parsed.success) return null;
  const tokens = parsed.data;
  const thinking = tokens.thoughtsTokenCount ?? 0;
  if (
    tokens.cachedContentTokenCount ||
    tokens.toolUsePromptTokenCount ||
    tokens.totalTokenCount !==
      tokens.promptTokenCount + tokens.candidatesTokenCount + thinking
  )
    return null;
  const rates = prices.parse(
    JSON.parse(
      readFileSync(
        new URL("../../config/pricing.json", import.meta.url),
        "utf8",
      ),
    ),
  )[model];
  if (!rates) return null;
  return (
    (tokens.promptTokenCount * rates.inputUsdPerMillion +
      tokens.candidatesTokenCount * rates.outputUsdPerMillion +
      thinking * rates.thinkingUsdPerMillion) /
    1_000_000
  );
}
