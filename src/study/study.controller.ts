import { Controller, Post, Body, HttpCode, Req } from "@nestjs/common";
import type { Request } from "express";
import { ApiOkResponse } from "@nestjs/swagger";
import { StudyService } from "./study.service.js";
import { jsonSchema } from "../shared/analysis.js";
import { NotesDto } from "./notes.dto.js";

@Controller("study")
export class StudyController {
  constructor(private study: StudyService) {}

  @Post("analyze")
  @HttpCode(200)
  @ApiOkResponse({
    schema: {
      type: "object",
      properties: {
        data: jsonSchema as Record<string, unknown>,
        metadata: {
          type: "object",
          properties: {
            mock: { type: "boolean" },
            geminiCalled: { type: "boolean" },
            estimatedCostUsd: { type: "number", nullable: true },
            tokenUsage: { type: "object", nullable: true },
            model: { type: "string" },
            cacheStatus: { type: "string", enum: ["HIT", "MISS", "BYPASS"] },
            responseTimeMs: { type: "number" },
          },
        },
      },
    },
  })
  analyze(@Body() body: NotesDto, @Req() req: Request) {
    return this.study.analyze(body.notes, req.res!.locals.start);
  }
}
