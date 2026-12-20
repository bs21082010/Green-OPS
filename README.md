# Green-OPS Engine — Autonomous Cloud Sustainability Platform

![CI](https://github.com/bs21082010/Green-OPS/actions/workflows/ci.yml/badge.svg)
![License: MIT](https://img.shields.io/badge/License-MIT-22c55e.svg)
![Node: >=20](https://img.shields.io/badge/Node-%3E%3D20-0284c7.svg)
![Monorepo: pnpm](https://img.shields.io/badge/Monorepo-pnpm-f59e0b.svg)

A zero-touch **cloud sustainability & carbon intelligence** monorepo that inventories cloud resources (AWS, Azure, GCP), estimates real-time grid carbon emissions (GHG Protocol Scope 1/2/3), enforces deployment carbon gates & department budgets, and automates waste remediation and compliance reporting (CSRD, SEC Climate, TCFD).

---

## Architecture & Packages

| Path | Description |
| ---- | ----------- |
| `web/` | React 19 + Vite + Tailwind CSS + Recharts dashboard (`@greenops/web`) |
| `server/` | Standalone backend API server with grid carbon intensity data |
| `packages/shared/` | Shared TypeScript types, utilities, and constants |
| `packages/database/` | Prisma database schema, client, and migrations |
| `services/discovery/` | Cloud resource discovery & classification (`ZOMBIE`, `IDLE`, `OVERSIZED`, `UNATTACHED`, `EFFICIENT`) |
| `services/optimizer/` | AI-powered rightsizing & carbon-aware workload optimization |
| `services/guardrails/` | Safety guardrails, dry-run enforcement, and deployment gates |
| `services/reporter/` | Automated CSRD / SEC / TCFD email & audit reporting |
| `services/scheduler/` | Cron-based autonomous orchestration |
| `scripts/` | GeoNames & grid carbon dataset builders |
| `infrastructure/docker/` | Dockerfiles and Nginx reverse proxy config |

---

## Quick Start

### Prerequisites
- **Node.js** `>= 20.0.0`
- **pnpm** `>= 9`
- **Docker** (optional, for Postgres, Redis, and full microservice stack)

### Local Development
```bash
cp .env.example .env
pnpm install
pnpm dev
```

### Build
```bash
# Build all packages, services, and web UI
pnpm build

# Vercel web build
pnpm build:vercel
```

### Docker Compose
```bash
cp .env.example .env
docker compose up --build
```

Services exposed by default:
- Web UI: `http://localhost:5173`
- Discovery API: `http://localhost:3001`
- Optimizer API: `http://localhost:3002`
- Guardrails API: `http://localhost:3003`
- Reporter API: `http://localhost:3004`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

---

## Scripts

| Command | Description |
| ------- | ----------- |
| `pnpm dev` | Run scheduler, services, and web UI concurrently |
| `pnpm build` | Build shared, database, all services, and web |
| `pnpm build:vercel` | Build shared, database, and web for Vercel |
| `pnpm test` | Run Vitest suite |
| `pnpm lint` | Run ESLint 9 across the monorepo |
| `pnpm typecheck` | Run TypeScript type check (`tsc --noEmit`) |
| `pnpm db:generate` | Generate Prisma client |
| `pnpm db:migrate` | Run database migrations |
| `pnpm db:seed` | Seed database |

---

## Configuration

Copy `.env.example` to `.env` and configure:
- `DATABASE_URL` / `REDIS_URL`
- `JWT_SECRET` / `API_KEY`
- Cloud provider credentials (`AWS_*`, `AZURE_*`, `GCP_*`)
- `OPENAI_API_KEY` & `AI_MODEL`
- `SMTP_*`, `REPORT_RECIPIENTS`, and `REPORT_CC` *(legacy `REPORT_RECIPEINTS` is also supported as a fallback)*
- Guardrail overrides (`GUARDRAIL_MAX_DOWNSIZE_PERCENT`, `GUARDRAIL_COOLDOWN_MINUTES`, `GUARDRAIL_DRY_RUN`)

See [about.txt](about.txt) for full domain background and use cases.

---

## Deployment

- **Vercel:** Configured via `vercel.json` (`pnpm build:vercel` → `web/dist`).
- **Docker / Self-Hosted:** Use `docker-compose.yml` and `infrastructure/docker/`.

## License

MIT — see [LICENSE](LICENSE).
