# Lesson 33 — Observability and deployment: see what happens, and stop without breaking anything

| | |
|---|---|
| Module | M11 · Production |
| Prerequisites | Lessons 1 (request ID, configuration), 7 (streaming), 32 (rate limit, fuse); Docker for the container; an OpenAI key only for `trace` |
| Verified on | 2026-12-25 (Node 22.24.0 in the image, Docker 29.10.2, OpenTelemetry SDK 3.2.0) |
| Checkpoint | see the commit "Lesson 33: traces, a safe log, metrics, …" |

## Objectives
1. Follow one question through the system and see where the time goes. 2. Write logs that help and don't tell secrets. 3. Build a small container and stop it without cutting off a customer. 4. Write a runbook.

## Acceptance criteria
- [x] One request is one trace: route, search, model call, every attempt of the SDK.
- [x] A test looks for a card number in every log line and span, and doesn't find it.
- [x] `/livez` stays 200 without the database, `/readyz` says 503, and comes back on its own.
- [x] Multi-stage image without compiler, tests or `.env`; runs as the user `node`.
- [x] `docker stop` in the middle of an answer: the customer gets the end, exit code 0.
- [x] 11 new tests without a key or a container.

## Architecture
`health routes → observeRequests (span, JSON line, metric) → our app → TracedProvider → BreakerProvider / FallbackProvider → SDK → tracedFetch (one span for each attempt)`
`SIGTERM → ready = no → short notice → finish answers (limit 8 s) → send traces → close the database → exit 0`

## Decisions
| Question | Choice | Why |
|---|---|---|
| Recording | OpenTelemetry API and SDK, no automatic instrumentation | few packages, and we decide what is recorded |
| Content of messages | never recorded | logs have no permissions and no deletion like the database |
| Log fields | a list of allowed fields | nobody can list everything that is private |
| Metric labels | route pattern, provider, model, result | a customer as a label makes thousands of series |
| Metrics port | its own port, default `127.0.0.1` | the exporter's default is all interfaces |
| Readiness | database yes, model provider no | the provider would take all servers out at once |
| `.dockerignore` | everything forbidden, a few folders allowed | a new private file is outside automatically |
| Stop | our limit 8 s, `--stop-timeout 10` | measured default on this computer: 3 s, documentation: 10 s |

## Files
`src/telemetry/telemetry.ts` · `traced.provider.ts` · `http.ts` · `log.ts` · `health.ts` · `stop.ts` · `telemetry.test.ts` · `scripts/l33-observe.ts` · `l33-slow-server.mjs` · `server/Dockerfile` · `lab/.dockerignore` · `tsconfig.build.json` · `lab/runbook.md`
Changed: `src/main.ts`, `src/config.ts`, `src/ai/select-provider.ts`, `.env.example`, `package.json` (seven OpenTelemetry packages, Node 22.15 or newer)

## Commands
```bash
cd lab/server
npm run l33 -- slow          # no key; also: log, and ready (needs DATABASE_URL)
npm run l33 -- trace         # your OpenAI key
cd ..                        # the folder "lab"
docker build -f server/Dockerfile -t support-desk .
docker run --stop-timeout 10 -p 127.0.0.1:3100:3100 -e AI_PROVIDER=claude-mock support-desk
```

## Verified output (`lab/runs/l33-*`)
| Run | Result |
|---|---|
| `trace` (live) | 2,252 ms: search 580 ms (561 ms of it the embedding request), model 1,668 ms |
| `slow` (simulated 429) | 3.2 s in one bar; with attempts: 405 ms with 429, a wait of about 2 s, 487 ms with 200 |
| `log` | one JSON line for each request; the question isn't in it; `/.env` appears as `unmatched` |
| `ready` | database gone: alive 200, ready 503; database back: both 200 |
| `docker` | image 449 MB, build stage 551 MB on disk, our part 107 MB; user `node`, 0 `.env` files, 0 tests |
| stop without our code | not process 1: 3 of 8 pieces, no end; as process 1: complete, then killed (137) |
| stop with our code | 8 of 8 pieces and the end, exit 0 after 5.5 s; an answer of 60 s is cut after 8 s, exit 0 |
| `grace` | default 3.0 s twice, with `--stop-timeout 10` 10.1 and 10.2 s |

**Limits:** built and run on one computer only. Not deployed to the internet, no load balancer, no Kubernetes, no TLS. The order of a deployment, rolling back, and serving the Angular files are described, not run. Traces were sent to a small test collector, not to a tracing product. The numbers for the alarms are only a start. The route of the knowledge assistant and the ledger get their spans when the modules are put together.

## Common errors
| Mistake | Instead |
|---|---|
| Questions and answers in the log | size, time, model, result, IDs |
| Customer ID as a metric label | trace or ledger |
| "Alive" asks the database | only "ready" does |
| `npm start` in the container | `node dist/main.js`, so the signal arrives |
| Trust the default time to stop | set it, and measure it |
| `trust proxy` too high | exactly the number of your own proxies |

## Interview Q&A
1. **An answer was slow yesterday. How do you find out why?** Request ID → log line → trace: each step and each attempt with its time, without the text of the question.
2. **Alive or ready?** Alive decides about a restart, ready about new customers.
3. **How do you deploy without breaking running answers?** Hear the signal, say "not ready", finish with a limit, send the last records, stop.

## Challenge
A span around the check of the quotes, with the number of citations and the result, but no text. **Done when** the picture shows why an answer was refused, and the leak test covers it.

## Sources
Read 2026-12-25: OpenTelemetry JavaScript packages (3.2.0) and conventions for generative AI (in development, moved to its own repository), Docker reference for `docker container stop`, Kubernetes probes, Node.js best practices for containers, Docker Hub tags of `node`.

**Next, Lesson 34:** module 12, the architecture of PulseDesk AI.
