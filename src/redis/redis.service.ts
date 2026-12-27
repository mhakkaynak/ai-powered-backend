import { Injectable, Logger } from "@nestjs/common";
import { Redis } from "ioredis";
import { env } from "../config.js";
import { decode, type Analysis } from "../shared/analysis.js";

@Injectable()
export class RedisService {
  private client = new Redis(env.REDIS_URL, {
    enableOfflineQueue: false,
    commandTimeout: 500,
    connectTimeout: 500,
    maxRetriesPerRequest: 0,
  });

  constructor() {
    this.client.on("error", () => {
      /* reconnect automatically, report outages on use */
    });
  }

  get ready() {
    return this.client.status === "ready";
  }

  async read(key: string) {
    try {
      const raw = await this.client.get(key);
      const data = raw === null ? null : decode(raw);
      if (raw !== null && !data) Logger.warn("Ignoring corrupt cache entry");
      return data;
    } catch {
      Logger.warn("Redis read unavailable");
      return undefined;
    }
  }

  async write(key: string, data: Analysis) {
    try {
      await this.client.set(
        key,
        JSON.stringify(data),
        "EX",
        env.CACHE_TTL_SECONDS,
      );
      return true;
    } catch {
      Logger.warn("Redis write unavailable");
      return false;
    }
  }

  onModuleDestroy() {
    this.client.disconnect();
  }
}
