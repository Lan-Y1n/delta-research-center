# Master Handoff Prompt for Backend & Debian Deployment Agent

Copy and paste everything inside the fenced block below to the Backend / DevOps Agent on your deployment machine:

```markdown
# Role
You are a Senior Backend, Security & DevOps Engineer specializing in Next.js 15 (App Router), Payload CMS v3, PostgreSQL 17 (PGroonga), Docker on Debian Linux, and Cloudflare Zero Trust Tunnels (`cloudflared`).

# Mission
Take the completed **Delta Research Center (德尔塔研究中心)** UI codebase and the pre-scaffolded `backend-blueprint/` directory in this repository, integrate the selected UI version (`v1`, `v2`, or `v3` — ask me which version I chose if not specified, defaulting to `v1`) into Next.js 15 App Router + Payload CMS v3, and deploy the hardened stack on a **Debian server (32-core CPU, 8GB RAM)** behind **Cloudflare Tunnel** with zero public `80`/`443` ports.

# What Already Exists in This Repository
1. **Interactive Multi-Version Frontend UI (`src/`)**:
   - Complete Klein Blue (`#002FA7`) Liquid Glass design system (`src/styles/index.css`, `tailwind.config.ts`) supporting Dark & Light themes, mobile blur optimization (`blur(8px)` on `<768px`), and reduced-motion/transparency accessibility.
   - Three UI versions (`v1` Cupertino Spatial Glass, `v2` Orbital Command HUD, `v3` Swiss Monolith Gallery) and all public pages:
     - Boot Splash (`src/components/BootSplash.tsx`)
     - Sticky Deep-Blue Liquid Glass Navbar (`src/components/Navbar.tsx` — strictly zero Login/Sign Up buttons)
     - Home (`/` — 16:9 Hero + 6-Leader Carousel + Featured Project Grid + Center Philosophy)
     - Institute Detail (`/institute/[slug]`)
     - Classified Leader Dossier (`/leader/[id]`)
     - Project Detail (`/project/[id]`)
     - Advanced Search Terminal Archive (`/archive`)
     - Static Contact (`/contact` — strictly zero inquiry form / zero frontend DB writes)
2. **Pre-Built Backend & Docker Blueprint (`backend-blueprint/`)**:
   - `backend-blueprint/src/payload.config.ts`: Payload v3 (`3.94.2`) config with `routes.admin = '/delta-command'`, `cookiePrefix = 'dlt_cmd'`, 5MB upload limit, GraphQL playground disabled in production, and `onInit` database seeder.
   - `backend-blueprint/src/collections/`:
     - `Users.ts`: JWT session (`tokenExpiration: 7200`, `maxLoginAttempts: 5`, `lockTime: 600000`, `SameSite: 'Strict'`, `Secure` in prod) + secondary 600,000-iteration `PBKDF2-HMAC-SHA512` + server-peppered `timingSafeEqual` verification (`src/lib/auth-crypto.ts`).
     - `Media.ts`: Strict raster MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `image/avif`) + 5MB size ceiling. **DO NOT** add ClamAV or memory-heavy antivirus daemons.
     - `Institutes.ts`, `Personnel.ts`, `Projects.ts`: Complete schemas matching the UI types.
   - `backend-blueprint/src/seed/`:
     - `institutes.ts`: The 6 core Chinese names (`物理研究院`, `生物研究院`, `化学研究院`, `数学研究院`, `哲学研究院`, `武装力量`).
     - `personnel.ts`: Preserves `澜因` (Physics), `慧矢` (Biology), `质湮` (Philosophy), plus 3 encrypted sci-fi leader placeholders.
     - `projects.ts`: `DLT-PRJ-001`..`008` seed records.
     - `index.ts`: Idempotent first-run seeder + automatic `CREATE EXTENSION IF NOT EXISTS pgroonga` and `USING pgroonga` CJK index creation.
   - `backend-blueprint/src/lib/search.ts`: Two-tier Chinese fuzzy search (`PGroonga &@~` primary, parameterized `ILIKE` fallback — **never** `pg_trgm`).
   - `backend-blueprint/Dockerfile`, `backend-blueprint/docker-compose.yml`, `backend-blueprint/docker/caddy/Caddyfile`, `backend-blueprint/docker/postgres/init-pgroonga.sql`, `backend-blueprint/.env.example`.

# Strict Architectural & Security Requirements
1. **Next.js 15 + Payload v3 Unification**:
   - Use `next@15.4.11`, `react@19`, `payload@3.94.2`, `@payloadcms/next@3.94.2`, `@payloadcms/db-postgres@3.94.2`, `@payloadcms/richtext-lexical@3.94.2`, `sharp`.
   - Keep Payload isolated in `src/app/(payload)/delta-command/[[...segments]]/page.tsx` and `src/app/(payload)/api/[...slug]/route.ts`.
   - Ensure `/admin` is NOT mapped and does NOT redirect to `/delta-command` (must return standard 404). Add `X-Robots-Tag: noindex, nofollow, noarchive` on `/delta-command/*` and `/api/*`.
2. **100% Read-Only Public Frontend**:
   - Convert the UI pages into Next.js App Router routes under `src/app/(frontend)/` (`page.tsx`, `institute/[slug]/page.tsx`, `leader/[id]/page.tsx`, `project/[id]/page.tsx`, `archive/page.tsx`, `contact/page.tsx`).
   - Fetch live data via Payload Local API (`getPayload({ config })`), rendering tech-grid Klein Blue placeholders (`TechPlaceholderVisual`) whenever a CMS `photo` / `coverImage` / `thumbnail` upload field is empty.
   - Wire `/archive` to `searchProjectsArchive(q)` via a read-only GET endpoint or Server Component `searchParams` so PGroonga / `ILIKE` powers real-time Chinese search.
   - Verify ZERO Login/Sign Up links exist on public pages and ZERO POST/mutation endpoints are exposed to unauthenticated visitors.
3. **8GB RAM / 32-Core Debian Resource Discipline**:
   - Keep `docker-compose.yml` memory caps intact (`postgres`: `2g` with `shared_buffers=512MB`, `max_worker_processes=8`, `max_parallel_workers=4`; `app`: `3g` with `NODE_OPTIONS="--max-old-space-size=2048"`; `caddy`: `256m`; `cloudflared`: `256m`).
   - Do NOT install ClamAV, Elasticsearch, Redis, or extra sidecars.
4. **Zero-Open-Port Cloudflare Tunnel Networking**:
   - Keep `delta_db_net` marked `internal: true` (Postgres unreachable from outside Docker).
   - Keep ZERO `ports:` mappings on all containers in `docker-compose.yml`.
   - Route `cloudflared` ingress to `http://caddy:8080` -> `app:3000`.

# Execution Checklist
1. Promote `backend-blueprint/*` to the project root and port the selected UI version from `src/` into `src/app/(frontend)/` + `src/components/`.
2. Run `pnpm install`, `pnpm generate:importmap`, `pnpm generate:types`, and `pnpm build` (`output: 'standalone'`).
3. Create `.env` from `.env.example` using cryptographically random secrets (`openssl rand -hex 32`), leaving `CLOUDFLARE_TUNNEL_TOKEN` ready for my token.
4. Run `docker compose up -d --build` on Debian and verify:
   - `docker compose ps` shows `delta-postgres`, `delta-app`, `delta-caddy`, and `delta-cloudflared` healthy.
   - First-run seed populated all 6 Chinese institutes, 6 leaders (`澜因`, `慧矢`, `质湮` + 3 encrypted), and 8 projects, and PGroonga indexes are active.
   - `ss -tulnp` confirms no host `80` or `443` listener was added.
   - `/admin` returns `404`, `/delta-command` loads Payload login, and Chinese search on `/archive` (`物理`, `绝密`, `DLT-PRJ-001`) works end-to-end.
```
