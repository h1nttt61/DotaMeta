# DotaMeta

Rails 8, PostgreSQL and React application for Dota 2 statistics and drafting.

## Local development with Docker

Install Docker with Compose v2, then run one command from the repository root.

```sh
docker compose -f compose.local.yaml up --build -d
```

Open http://localhost:3000. The image builds the React app and serves it through Rails. PostgreSQL and the background statistics refresh run in Compose. Local credentials in this file are for loopback development only.

```sh
docker compose -f compose.local.yaml logs -f app draft-refresh
docker compose -f compose.local.yaml down
```

Use the production configuration below for an internet-facing server. Native Ruby and Vite development remains available for contributors who need hot reload.

## Hero item builds

Open a hero in Meta and select a position. Builds use completed items from parsed professional matches, with positions estimated from lanes and last hits. Components and consumables are filtered out. Each item shows its observed purchase frequency and median purchase time. This is a sample of purchases, not a guaranteed build order.

The background refresh accumulates up to 500 distinct matches of one patch. The first run may have little data for uncommon hero positions. Refreshes need access to OpenDota and may take a few minutes. Missing data is shown explicitly.

## Draft statistics

The draft page reads the last saved professional match snapshot. Refresh it with `bundle exec rails draft:refresh`. The task samples up to 40 recent professional matches from the same patch, respects a request interval and preserves the previous snapshot on failure. The first collection can take a minute or longer. Without a snapshot, pair scores are neutral. Role assignments and scores are heuristics and are not calibrated win probabilities.

## Daily hero quiz

The quiz at `/daily-quiz` requires a signed-in account with a linked Steam ID. A new puzzle starts at 00:00 UTC. Each player gets one round per day, with four guesses and three optional clues. A correct answer earns 100 points, minus 20 per extra clue and 10 per previous wrong guess. Four wrong guesses earn zero. Completed rounds contribute to the cumulative top 100.

The server stores the daily puzzle and scores, locks round updates, and reveals the answer only after the round ends. The catalog in `config/daily_quiz_heroes.yml` contains original Russian riddles and ability names. The puzzle order is derived from the Rails secret. Back up the database before applying migrations on an existing deployment.

## Player profiles and matches

The signed-in profile and the Matches page show the linked Steam account's paginated public match history. Open a match to inspect player inventories, backpacks and purchase timestamps. Timings depend on OpenDota replay parsing and may be unavailable.

Regional leaderboards provide names and team IDs without account IDs. The regional profile searches OpenDota for candidate accounts and marks a unique nickname and team match when available. Choose a candidate to open their statistics and history. Names alone cannot establish identity.

The player comparison page at `/compare` accepts Account IDs or Steam64 IDs and compares the last 20 public matches. Frontend routes load on demand and the hero catalog is shared between views for five minutes.

## Deployment

The included Compose configuration runs PostgreSQL, Rails, a six-hour refresh loop and Caddy for HTTPS. Point a DNS record at the server and make ports 80 and 443 reachable. Docker Compose v2 is required.

1. Copy `deploy.env.example` to `.env` and set the hostname and two distinct random hexadecimal secrets. Generate each secret with `openssl rand -hex 32`. Keep this file outside Git.
2. Run `docker compose up --build -d`.
3. Inspect `docker compose logs -f app draft-refresh proxy` and open the HTTPS hostname.

The app runs database preparation on startup. Back up the PostgreSQL volume and test restores before upgrading. Existing databases with duplicate Steam IDs or duplicate favorites must be reviewed before applying the new unique indexes. Migrations deliberately do not delete duplicate records.

GitHub Actions runs Ruby, security, frontend and build checks on pushes and pull requests. A version tag matching `v*` publishes a container image to GHCR with an `-app` suffix on the repository name. To use it, set `DOTAMETA_IMAGE` in the server environment and run `docker compose pull && docker compose up -d --no-build`. Configure registry access if the package is private. Publishing an image does not automatically change a running server.

## Security and configuration

Session authentication uses Rails CSRF tokens for writes. The request guard limits declared body size and requests per process using the client IP resolved by Rails. Configure rate limiting at the reverse proxy for multi-instance deployments and preserve trusted proxy boundaries. Set `APP_HOST` to the public hostname. Same-origin deployment is the default. If hosting the frontend separately, configure `FRONTEND_ORIGINS` and `FRONTEND_URL` explicitly and review cookie and HTTPS settings.

Keep API keys, database passwords and Rails secrets in environment variables or a secret manager. Review Git history for accidentally committed secrets and rotate any exposed credentials. Do not commit `.env` or Rails master keys.
