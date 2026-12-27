import { fixture } from "../dist/gemini/mock.js";
import { decode } from "../dist/shared/analysis.js";
import { cacheKey } from "../dist/study/key.js";
import { env } from "../dist/config.js";

test("schema rejects invalid quiz shapes", () => {
  expect(decode("oops")).toBeNull();
  for (const mutate of [
    (q) => q.pop(),
    (q) => q[0].options.pop(),
    (q) => (q[0].options[1] = q[0].options[0]),
    (q) => (q[0].correctIndex = 3),
  ]) {
    const copy = structuredClone(fixture);
    mutate(copy.questions);
    expect(decode(JSON.stringify(copy))).toBeNull();
  }
});
test("keys isolate input, model and mode", () => {
  const key = cacheKey("abc");
  expect(key).toMatch(/^webinar:study:mock:[a-f0-9]{64}$/);
  expect(cacheKey("abc")).toBe(key);
  expect(cacheKey("abd")).not.toBe(key);
  env.MOCK_AI = false;
  expect(cacheKey("abc")).not.toBe(key);
  env.MOCK_AI = true;
  env.GEMINI_MODEL += "2";
  expect(cacheKey("abc")).not.toBe(key);
});
