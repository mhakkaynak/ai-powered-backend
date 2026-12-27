import "reflect-metadata";
import { randomUUID } from "node:crypto";
import { ConsoleLogger, Logger, Module, ValidationPipe } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import type { Request, Response, NextFunction } from "express";
import { StudyModule } from "./study/study.module.js";
import { HealthModule } from "./health/health.module.js";
import { Errors } from "./shared/errors.js";

@Module({ imports: [StudyModule, HealthModule] })
class AppModule {}

export async function createApp() {
  const app = await NestFactory.create(AppModule, {
    logger: new ConsoleLogger({ json: true }),
  });
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = randomUUID();
    res.locals.start = performance.now();
    res.setHeader("x-request-id", requestId);
    res.on("finish", () =>
      Logger.log({
        requestId,
        method: req.method,
        status: res.statusCode,
        elapsedMs: performance.now() - res.locals.start,
      }),
    );
    next();
  });
  app.setGlobalPrefix("api");
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );
  app.useGlobalFilters(new Errors());
  SwaggerModule.setup(
    "docs",
    app,
    SwaggerModule.createDocument(
      app,
      new DocumentBuilder().setTitle("Study Assistant").setVersion("1").build(),
    ),
  );
  return app;
}
