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
# ai-powered-backend
