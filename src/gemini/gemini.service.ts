import { GoogleGenAI } from "@google/genai";
import {
  Injectable,
  BadGatewayException,
  GatewayTimeoutException,
} from "@nestjs/common";
import { env } from "../config.js";
import { decode, jsonSchema } from "../shared/analysis.js";
import { instruction } from "./prompt.js";
import { fixture } from "./mock.js";

@Injectable()
export class GeminiService {
  private client = env.MOCK_AI
    ? null
    : new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });

  async generate(notes: string) {
    if (!this.client) return { raw: JSON.stringify(fixture), tokenUsage: null };
    const signal = AbortSignal.timeout(env.GEMINI_TIMEOUT_MS);
    try {
      const result = await this.client.models.generateContent({
        model: env.GEMINI_MODEL,
        contents: JSON.stringify({ notes }),
        config: {
          systemInstruction: instruction,
          responseMimeType: "application/json",
          responseJsonSchema: jsonSchema,
          maxOutputTokens: env.GEMINI_MAX_OUTPUT_TOKENS,
          abortSignal: signal,
        },
      });
      return {
        raw: result.text ?? "",
        tokenUsage: result.usageMetadata ?? null,
      };
    } catch (error) {
      if (error instanceof Error) {
        console.error("Gemini error:", error.message);
      }
      if (signal.aborted) {
        throw new GatewayTimeoutException("Gemini timeout");
      }
      throw new BadGatewayException("Gemini request failed");
    }
  }

  async analyze(notes: string) {
    const { raw, tokenUsage } = await this.generate(notes);
    const data = decode(raw);
    if (!data) throw new BadGatewayException("Invalid analysis");
    return { data, tokenUsage };
  }
}
