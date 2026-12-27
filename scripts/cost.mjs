import { readFileSync } from "node:fs";
import { estimateCost } from "../dist/shared/cost.js";

// Pass a file containing { "model": "...", "usage": { ... } } for actual usage.
const sample = {
  model: "example-model",
  usage: {
    promptTokenCount: 1000,
    candidatesTokenCount: 400,
    thoughtsTokenCount: 100,
    totalTokenCount: 1500,
  },
};
const input = process.argv[2]
  ? JSON.parse(readFileSync(process.argv[2], "utf8"))
  : sample;
console.log("Model:", input.model);
console.log("Usage:", input.usage);
console.log(
  "Estimated USD:",
  estimateCost(input.model, input.usage) ??
    "Unavailable (configure rates and provide complete usage)",
);
