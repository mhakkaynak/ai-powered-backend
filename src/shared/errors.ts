import { Catch, HttpException, type ArgumentsHost } from "@nestjs/common";
import type { Response } from "express";

@Catch()
export class Errors {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const statusCode = error instanceof HttpException ? error.getStatus() : 500;
    const body = error instanceof HttpException ? error.getResponse() : null;
    const message =
      body && typeof body === "object" && "message" in body
        ? body.message
        : "Internal server error";
    res
      .status(statusCode)
      .json({ statusCode, message, requestId: res.getHeader("x-request-id") });
  }
}
