import { Module } from "@nestjs/common";
import { GeminiModule } from "../gemini/gemini.module.js";
import { RedisModule } from "../redis/redis.module.js";
import { StudyService } from "./study.service.js";
import { StudyController } from "./study.controller.js";

@Module({
  imports: [RedisModule, GeminiModule],
  controllers: [StudyController],
  providers: [StudyService],
})
export class StudyModule {}
