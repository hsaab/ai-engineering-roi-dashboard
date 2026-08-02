# AGENTS.md

## Cursor Cloud specific instructions

### Project overview

Single Next.js 14 (App Router) application — AI Engineering ROI Dashboard. No monorepo, no databases, no Docker.

### Running the app

```bash
npm run dev   # http://localhost:3000
```

All 7 dashboard pages render from bundled mock data (`lib/data/mock/`). No network access or external services needed for the core UI.

### Key commands

| Task | Command |
|------|---------|
| Dev server | `npm run dev` |
| Lint | `npm run lint` |
| Type check | `npm run typecheck` |
| Production build | `npm run build` |

### Known issues

- `npm run typecheck` and `npm run build` fail with pre-existing TS errors on `main` (references to `bugbotCriticalFindings` and `avgContextUsagePct` properties not yet defined in the type interfaces, and `FindingsTuple` expecting 3 elements but receiving 4). The dev server (`npm run dev`) compiles fine regardless because Next.js dev mode does not enforce strict type checking at startup.
- `npm run lint` passes cleanly.

### AI Analyst chat (optional)

The floating chat panel requires `ANTHROPIC_API_KEY` in `.env.local`. Without it, all dashboard pages still work — the chat just shows a "key not configured" message. This is not blocking for development or testing of the dashboard UI.

### Environment notes

- Node v22+ and npm 10+ are expected.
- No `.nvmrc` or version manager config exists; the system Node is used directly.
- The `.env.local` file is gitignored. Copy from `.env.example` if it doesn't exist.
