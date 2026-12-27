import { z } from "zod";

export const schemaVersion = "1";
const text = z.string().trim().min(1);
const question = z.strictObject({
  question: text,
  options: z
    .array(text)
    .length(3)
    .refine(
      (items) =>
        new Set(
          items.map((s) =>
            s.normalize().toLocaleLowerCase("tr").replace(/\s+/g, " "),
          ),
        ).size === 3,
    ),
  correctIndex: z.int().min(0).max(2),
});

export const analysis = z.strictObject({
  summary: text,
  keywords: z.array(text).min(1),
  questions: z.array(question).length(3),
});
export type Analysis = z.infer<typeof analysis>;
export const jsonSchema = z.toJSONSchema(analysis, { target: "draft-7" });

export function decode(raw: string): Analysis | null {
  try {
    return analysis.parse(JSON.parse(raw));
  } catch {
    return null;
  }
}
