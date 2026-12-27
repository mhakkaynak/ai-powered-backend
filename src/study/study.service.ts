import { Injectable } from "@nestjs/common";
import { estimateCost } from "../shared/cost.js";
import { env } from "../config.js";
import { GeminiService } from "../gemini/gemini.service.js";
import { RedisService } from "../redis/redis.service.js";
import { cacheKey } from "./key.js";

@Injectable()
export class StudyService {
  constructor(
    private redis: RedisService,
    private gemini: GeminiService,
  ) {}

  async analyze(notes: string, start: number) {
    const key = cacheKey(notes);
    const cached = await this.redis.read(key);

    const { data, tokenUsage } = cached
      ? { data: cached, tokenUsage: null }
      : await this.gemini.analyze(notes);

    let cacheStatus = cached ? "HIT" : "BYPASS";
    if (cached === null && (await this.redis.write(key, data)))
      cacheStatus = "MISS";

    return {
      data,
      metadata: {
        cacheStatus,
        responseTimeMs: Number((performance.now() - start).toFixed(3)),
        geminiCalled: !cached && !env.MOCK_AI,
        model: env.MOCK_AI ? "mock" : env.GEMINI_MODEL,
        tokenUsage,
        estimatedCostUsd: env.MOCK_AI
          ? null
          : estimateCost(env.GEMINI_MODEL, tokenUsage),
        mock: env.MOCK_AI,
      },
    };
  }
}
