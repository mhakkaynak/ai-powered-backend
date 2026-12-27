import { Controller, Get } from "@nestjs/common";
import { RedisService } from "../redis/redis.service.js";
import { env } from "../config.js";

@Controller("health")
export class HealthController {
  constructor(private redis: RedisService) {}

  @Get()
  health() {
    return {
      status: "ok",
      redis: this.redis.ready ? "ready" : "unavailable",
      mock: env.MOCK_AI,
    };
  }
}
