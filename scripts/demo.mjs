import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";

const mode = process.argv[2];
process.env.MOCK_AI = "true";
const { decode } = await import("../dist/shared/analysis.js");
const { fixture } = await import("../dist/gemini/mock.js");

if (mode === "validation") {
  console.log("Valid fixture accepted:", !!decode(JSON.stringify(fixture)));
  console.log(
    "Invalid output accepted:",
    !!decode(JSON.stringify({ summary: "Incomplete" })),
  );
} else if (mode === "hallucination") {
  const falseClaim = {
    ...fixture,
    summary: "Redis stores all data exclusively on paper.",
  };
  console.log("False claim:", falseClaim.summary);
  console.log("Structurally valid:", !!decode(JSON.stringify(falseClaim)));
  console.log(
    "Zod checks structure; factual accuracy needs a separate evaluation.",
  );
} else if (["concurrency", "benchmark", "bypass"].includes(mode)) {
  if (mode === "bypass") process.env.REDIS_URL = "redis://127.0.0.1:1";
  const { createApp } = await import("../dist/app.js");
  const { GeminiService } = await import("../dist/gemini/gemini.service.js");
  const app = await createApp();
  app.useLogger(false);
  try {
    await app.listen(0, "127.0.0.1");
    const base = await app.getUrl();
    if (mode !== "bypass") {
      let ready = false;
      for (let attempt = 0; attempt < 30; attempt++) {
        const health = await fetch(base + "/api/health").then((r) => r.json());
        if (health.redis === "ready") {
          ready = true;
          break;
        }
        await delay(100);
      }
      if (!ready)
        throw Error(
          "Redis unavailable. Start it with docker compose up -d redis.",
        );
    }
    const service = app.get(GeminiService);
    const generate = service.generate.bind(service);
    let calls = 0;
    service.generate = async (notes) => {
      calls++;
      if (mode === "concurrency") await delay(250);
      return generate(notes);
    };
    const notes =
      "Redis verileri bellekte tutar. TTL kayıt ömrünü belirler. " +
      randomUUID();
    const request = async () => {
      const response = await fetch(base + "/api/study/analyze", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ notes }),
      });
      if (!response.ok) throw Error("Request failed: " + response.status);
      return (await response.json()).metadata;
    };
    if (mode === "concurrency") {
      const results = await Promise.all(Array.from({ length: 10 }, request));
      console.table(
        results.map(({ cacheStatus, responseTimeMs }) => ({
          cacheStatus,
          responseTimeMs,
        })),
      );
      console.log("Mock generations:", calls, "(250 ms simulated latency)");
    } else if (mode === "benchmark") {
      console.table(
        [await request(), await request()].map(
          ({ cacheStatus, responseTimeMs }) => ({
            cacheStatus,
            responseTimeMs,
          }),
        ),
      );
    } else {
      console.log("Unavailable Redis:", await request());
    }
  } finally {
    await app.close();
  }
} else {
  throw Error("Unknown demo: " + mode);
}
