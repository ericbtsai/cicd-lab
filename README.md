# CI/CD lab: todo API

A tiny TypeScript HTTP API used as the hands-on lab for the agentic CI/CD course.
It's deliberately small so the pipeline is the interesting part.

## Run it

Needs Node 22.12 or newer (24 recommended, see `.nvmrc`).

```bash
npm install        # first time only: also creates package-lock.json, commit it
npm test           # vitest: unit + HTTP tests
npm run lint       # eslint
npm run typecheck  # tsc, no output files
npm run build      # compiles src/ to dist/
npm start          # serves on http://localhost:3000
```

Try it:

```bash
curl localhost:3000/health
curl -X POST localhost:3000/todos -d '{"title":"learn CI"}'
curl localhost:3000/todos
curl -X PATCH localhost:3000/todos/1
```

## What's here

| Path | What it is |
|---|---|
| `src/` | The API (`app.ts` routes, `todos.ts` store, `server.ts` entry point) |
| `test/` | Vitest tests |
| `Dockerfile` | Two-stage container build (Module 3) |
| `evals/` | An AI PR-triage step plus its eval suite (Module 7) |
| `lab/` | Exercise materials, like the prompt-injection issue (Module 6) |
| `solutions/` | Reference workflow files for each module. Try it yourself first |

## Notes

- `typescript` is pinned to `~6.0` because `typescript-eslint` doesn't support newer
  TypeScript yet. Peer-dependency lag like this is normal; Dependabot (Module 4) will
  tell you when it clears.
- `npm run evals` calls the Claude API and costs a little money per run. It needs
  credentials: `ant auth login` locally, or set `ANTHROPIC_API_KEY`.
