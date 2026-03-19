# Contributing to DataPilot

## Setup

```bash
git clone https://github.com/rabari1102/datapilot.git
cd datapilot
npm install
cp .env.example .env
# Add your OPENAI_API_KEY
docker compose -f infra/docker/docker-compose.yml up postgres redis minio -d
npx ts-node -r tsconfig-paths/register scripts/seed.ts
npm run start:dev
```

## Branch Strategy

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready |
| `develop` | Integration |
| `feature/*` | New features |
| `fix/*` | Bug fixes |

## Commit Convention

`type(scope): description`

Scopes: `extraction`, `documents`, `schemas`, `webhooks`, `storage`, `worker`, `config`, `infra`

## Testing

```bash
npm run test          # Unit tests
npm run test:cov      # With coverage report
```

## Adding a New Extraction Template

1. Add schema to `docs/EXTRACTION_SCHEMAS.md`
2. Seed via `scripts/seed.ts` or POST `/api/schemas`
3. Reference schemaId when uploading documents
