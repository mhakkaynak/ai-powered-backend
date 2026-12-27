import { jest } from "@jest/globals";
import request from "supertest";
import { Redis } from "ioredis";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { createApp } from "../dist/app.js";
import { GeminiService } from "../dist/gemini/gemini.service.js";
import { RedisService } from "../dist/redis/redis.service.js";
import { cacheKey } from "../dist/study/key.js";

const app = await createApp();
app.useLogger(false);
await app.init();
const api = request(app.getHttpServer());
const notes = "Redis TTL " + randomUUID();
const post = (value) => api.post("/api/study/analyze").send({ notes: value });
afterAll(() => app.close());
test("health, docs and validation", async () => {
  await api.get("/api/health").expect(200);
  await api.get("/docs").expect(200);
  const r = await post("  a  ").expect(400);
  expect(r.body.requestId).toBe(r.headers["x-request-id"]);
});
test("invalid output never cached", async () => {
  const write = jest.spyOn(app.get(RedisService), "write");
  jest
    .spyOn(app.get(GeminiService), "generate")
    .mockResolvedValueOnce({ raw: "{}", tokenUsage: null });
  await post(notes).expect(502);
  expect(write).not.toHaveBeenCalled();
  jest.restoreAllMocks();
});
test("offline fallback", async () => {
  if (process.env.TEST_REDIS_URL)
    jest.spyOn(app.get(RedisService), "read").mockResolvedValueOnce(undefined);
  const r = await post(notes).expect(200);
  expect(r.body.metadata).toMatchObject({
    cacheStatus: "BYPASS",
    mock: true,
    geminiCalled: false,
    tokenUsage: null,
  });
  expect(r.body.data.questions).toHaveLength(3);
  jest.restoreAllMocks();
});
(process.env.TEST_REDIS_URL ? test : test.skip)(
  "real Redis lifecycle",
  async () => {
    const redis = new Redis(process.env.TEST_REDIS_URL);
    const key = cacheKey(notes);
    try {
      await redis.set(key, "invalid", "EX", 10);
      const check = async (value, status) => {
        const { body } = await post(value).expect(200);
        console.log(status, body.metadata.responseTimeMs);
        expect(body.metadata.cacheStatus).toBe(status);
      };
      await check(notes, "MISS");
      await delay(250);
      await check("  " + notes.replace(" ", "   "), "HIT");
      expect(await redis.pttl(key)).toBeLessThan(1900);
      await check(notes + "2", "MISS");
      await delay(2050);
      await check(notes, "MISS");
    } finally {
      await redis.del(key, cacheKey(notes + "2"));
      redis.disconnect();
    }
  },
);
