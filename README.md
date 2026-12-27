# AI-Powered Study Assistant

A local NestJS API that turns study notes into a Turkish summary, keywords, and multiple-choice questions. It supports Google Gemini for live generation and a built-in mock for local development. Redis caches validated results when available.

## Requirements

- Node.js 26 and npm
- Docker Compose or an existing Redis instance (optional for running the API)

## Getting started

Run these commands from the project root.

```sh
npm ci
cp .env.example .env
docker compose up -d redis
npm run build
npm start
```

The API listens on `127.0.0.1:3000` by default. Open [Swagger UI](http://127.0.0.1:3000/docs) to explore and send requests.

You can skip Docker Compose. If Redis is unavailable, analysis can still run with cache status `BYPASS`.

## API

### Health

```sh
curl http://127.0.0.1:3000/api/health
```

The response includes process status, Redis readiness, and whether mock mode is enabled.

### Analyze notes

```sh
curl -i http://127.0.0.1:3000/api/study/analyze \
  -H 'Content-Type: application/json' \
  -d '{"notes":"Redis verileri bellekte tutar. TTL kayıt ömrünü belirler. Süre dolunca kayıt silinir."}'
```

The `notes` field must contain 10–12,000 characters after Unicode normalization, trimming, and whitespace collapsing. Unknown fields are rejected.

The response contains `data` with a summary, keywords, and three questions. Each question has three options and a zero-based `correctIndex`. The `metadata` object includes cache status, model, mock mode, whether Gemini was called, token usage when available, and response time in milliseconds.

Repeat the request within the cache TTL to see `HIT` when Redis is available. A successful generation and cache write returns `MISS`. If caching fails, the response can still succeed with `BYPASS`.

Validation errors return 400. Provider or invalid-output errors return 502, and provider timeouts return 504. The `X-Request-Id` response header correlates requests with logs and error responses.

## Configuration

Set values in `.env` and restart the API after changes.

| Variable | Default | Description |
| --- | --- | --- |
| `MOCK_AI` | `true` | Return a fixed Turkish fixture when enabled |
| `GEMINI_API_KEY` | Empty | Required when mock mode is disabled |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Gemini model identifier |
| `GEMINI_TIMEOUT_MS` | `20000` | Provider timeout in milliseconds |
| `GEMINI_MAX_OUTPUT_TOKENS` | `2048` | Maximum generated output tokens |
| `CACHE_TTL_SECONDS` | `60` | Redis cache lifetime in seconds |
| `REDIS_URL` | `redis://127.0.0.1:6379` | Redis connection URL |
| `PORT` | `3000` | Local HTTP port |

For live generation, set `MOCK_AI=false`, provide `GEMINI_API_KEY`, and choose a model available to your account that supports structured JSON output. Live requests send notes to Google and may incur charges. Keep API keys in the local `.env` file.

## Tests and lint

```sh
npm run lint
npm test
npm run test:e2e
```

Tests use mock AI mode. The end-to-end suite skips the Redis lifecycle test unless `TEST_REDIS_URL` is set. To run it with the Compose Redis instance, start Redis and run

```sh
docker compose up -d redis
TEST_REDIS_URL=redis://127.0.0.1:6379 npm run test:e2e
```

The lifecycle test uses a two-second cache TTL and temporary keys. Stop the local Redis container with `docker compose stop redis`.

## Implementation

The API validates input with NestJS and validates generated and cached JSON with Zod. Cache keys incorporate normalized notes and relevant generation settings and contract versions. Cache hits do not extend the TTL. Concurrent misses can trigger multiple provider calls.

## Presentation demos

Build and run each experiment from the repository root. The scripts use mock AI and never call Gemini unless you explicitly run the live evaluation command.

```sh
npm run demo:validation
npm run demo:hallucination
npm run demo:cost
npm run demo:evaluation
npm run demo:bypass
```

For the cache experiments, start Redis first. Set `REDIS_URL` if using a different instance.

```sh
docker compose up -d redis
npm run demo:concurrency
npm run demo:benchmark
```

- **Validation** compares a valid fixture with an incomplete response.
- **Hallucination** passes a deliberately false statement through the structural schema.
- **Concurrency** sends ten simultaneous requests with 250 ms of simulated generation latency. The generation count shows how concurrent misses can cause a cache stampede.
- **Benchmark** sends the same unique input twice and reports MISS and HIT response times. Timings depend on the machine.
- **BYPASS** starts an isolated API instance with an unavailable Redis address.
- **Cost** calculates a sample estimate using illustrative rates.

The HTTP demos start and close their own local API instance on an ephemeral port. Cache demos create keys with unique inputs that expire according to the configured TTL.

## Postman

Import [the collection](postman/ai-powered-backend.postman_collection.json) and [the local environment](postman/local.postman_environment.json). Select **Local**, start the API, and run requests 01–08 in order. Request 05 creates a unique cache input for 06 and 08. Run 06 before the TTL expires and 08 after it expires. Request 09 requires the API to be started with an unavailable Redis URL, for example `REDIS_URL=redis://127.0.0.1:1 npm start`.

## Token costs

Set model-specific rates in [config/pricing.json](config/pricing.json) using USD per million tokens. The included `example-model` rates are fictional. Add the exact model identifier and applicable rates for your provider pricing before using live estimates. Prices can vary by model, context length, and service tier. This calculator assumes a single rate per token category.

```json
{
  "your-model-id": {
    "inputUsdPerMillion": 1,
    "outputUsdPerMillion": 2,
    "thinkingUsdPerMillion": 2
  }
}
```

The numbers above are examples. The API returns `estimatedCostUsd` when model rates and consistent usage counts are available. Cached input and tool-use usage are currently unsupported for cost estimation and return null. Cache hits have no new provider usage. The estimate excludes other charges.

To calculate from a saved JSON file containing `model` and `usage`, run

```sh
npm run demo:cost -- usage.json
```

## AI evaluation

The [dataset](evaluation/dataset.json) contains ten multiple-choice questions with reference answers and options. The runner validates each JSON answer and compares its index with the reference index. It reports accuracy over all cases, including failed responses in the denominator. This small question-answering benchmark measures answer selection and requires human review before drawing broader conclusions about model quality.

```sh
npm run demo:evaluation
```

For live evaluation, set `GEMINI_API_KEY` and an available `GEMINI_MODEL` in `.env`, then explicitly run

```sh
npm run demo:evaluation:live
```

This sends the dataset to Google and may incur charges. The runner reports valid outputs, correct answers, latency, and total tokens when reported. Mock mode uses a deterministic baseline to exercise the runner.

## Architecture

```mermaid
flowchart TD
    Client --> Controller[NestJS controller]
    Controller --> Validation[Request validation]
    Validation -->|Invalid| Error[HTTP error]
    Validation -->|Valid| Study[Study service]
    Study --> Redis[(Redis)]
    Redis -->|Valid HIT| Response[HTTP response]
    Study -->|MISS or unavailable| Gemini[Gemini or mock]
    Gemini --> Zod[Zod validation]
    Zod -->|Invalid| Error
    Zod -->|Valid| Write[Cache write if available]
    Write --> Response
```

## Challenges

- [ ] Add English language support.
- [ ] Make the number of questions configurable.
- [ ] Implement a rate limiter.
- [ ] Add request coalescing to prevent cache stampedes.
- [ ] Implement AI response evaluation with a factual grading rubric.
- [ ] Build a simple frontend.
- [ ] Compare different Gemini models.
- [ ] Implement a question generation endpoint.
