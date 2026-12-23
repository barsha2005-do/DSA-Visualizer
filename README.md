# Dry Run

A data structures and algorithms visualizer. Enter your own input, then play, pause, or step backwards through every comparison and change while the matching line of code is highlighted.

**Stack:** Next.js, TypeScript, GSAP, Node.js, Express.js, Zod, Vitest

## Features

- 11 algorithms: bubble, selection, insertion, merge, and quick sort; BFS, DFS, and Dijkstra; BST insert, search, and inorder traversal
- Compare two sorting or two graph algorithms side by side on the same input
- A timeline showing the whole run in colour, which you can drag to any step
- A plain-English explanation of every step
- Keyboard control (space, left and right arrows), mobile layout, and reduced-motion support

## Run it

Needs Node.js 22 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The API runs on port 4000.

```bash
npm test            # server and web tests
npm run typecheck
npm run build
```

## How it works

```
Browser (Next.js + GSAP)  --POST /api/trace-->  Express API
        ^                                            |
        |                                   validate input (Zod)
        |                                   run the algorithm once,
        |                                   recording a snapshot per step
        +------------- list of steps ---------------+
```

1. The server runs the algorithm and records each step: the line of code, a note, the counts, and the full state.
2. The browser stores the list and shows one step at a time. Because every step holds the full state, stepping back or jumping needs no undo logic.
3. GSAP animates each element from its old position to its new one.

Displayed code contains hidden markers such as `//@compare`. Traces refer to lines by marker name, not number, so editing the code can't highlight the wrong line.

### Tests

The tests run the code shown on screen as well as the trace, on seeded random inputs, and check that both give the same answer. They also check that no sorting step loses a value, and compare Dijkstra with Bellman-Ford.

## API

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| GET | `/api/algorithms` | List algorithms with their code and complexity |
| POST | `/api/trace` | Run an algorithm and return its steps |

```bash
curl -X POST localhost:4000/api/trace \
  -H "Content-Type: application/json" \
  -d '{"algorithm":"quick-sort","input":{"values":[3,1,2]}}'
```

Limits: 2 to 30 values for sorting, 20 for trees, and 12 nodes with 30 edges for graphs.

## Add an algorithm

Add a `define(...)` entry to the right file in `server/src/algorithms/`, then add it to the exported list at the bottom. It appears in the web app automatically. Update the expected count in `server/tests/api.test.ts`.

## Deploy

- **API:** any Node.js host. Build with `npm ci && npm run build -w server`, start with `npm start -w server`. It listens on `PORT`.
- **Web:** any Next.js host, with `web` as the root directory. Set `API_URL` to the API's address **before building**. The whole repository must be available to the build, because the web app imports types from `server/src/types.ts`.
