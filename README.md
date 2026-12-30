# DotaMeta

Rails 8, PostgreSQL and React application for Dota 2 statistics and drafting.

## Local development

Requirements include Ruby 3.4.13, PostgreSQL and Node.js 24.

```sh
bundle install
cd frontend && npm ci && cd ..
# Set DB_HOST, DB_USER and DB_PASSWORD if needed.
bundle exec rails db:prepare
bundle exec rails server
```

In a second terminal run `cd frontend && npm run dev` and open the Vite URL. Vite proxies API, Steam authentication and WebSocket requests to Rails.

```sh
RAILS_ENV=test bundle exec rails db:prepare
bundle exec rspec
bundle exec rubocop
bundle exec brakeman --no-pager
cd frontend && npm test && npm run lint && npm run build
```

## Draft statistics

The draft page reads the last saved professional match snapshot. Refresh it with `bundle exec rails draft:refresh`. The task samples up to 40 recent professional matches from the same patch, respects a request interval and preserves the previous snapshot on failure. The first collection can take a minute or longer. Without a snapshot, pair scores are neutral. Role assignments and scores are heuristics and are not calibrated win probabilities.

## Deployment

The included Compose configuration runs PostgreSQL, Rails, a six-hour refresh loop and Caddy for HTTPS. Point a DNS record at the server and make ports 80 and 443 reachable. Docker Compose v2 is required.

1. Copy `deploy.env.example` to `.env` and set the hostname and two distinct random hexadecimal secrets. Generate each secret with `openssl rand -hex 32`. Keep this file outside Git.
2. Run `docker compose build app` followed by `docker compose up -d --no-build`.
3. Inspect `docker compose logs -f app draft-refresh proxy` and open the HTTPS hostname.

The app runs database preparation on startup. Back up the PostgreSQL volume and test restores before upgrading. Existing databases with duplicate Steam IDs or duplicate favorites must be reviewed before applying the new unique indexes. Migrations deliberately do not delete duplicate records.

GitHub Actions runs Ruby, security, frontend and build checks on pushes and pull requests. A version tag matching `v*` publishes a container image to GHCR with an `-app` suffix on the repository name. To use it, set `DOTAMETA_IMAGE` in the server environment and run `docker compose pull && docker compose up -d --no-build`. Configure registry access if the package is private. Publishing an image does not automatically change a running server.

## Security and configuration

Session authentication uses Rails CSRF tokens for writes. The request guard limits declared body size and requests per process using the client IP resolved by Rails. Configure rate limiting at the reverse proxy for multi-instance deployments and preserve trusted proxy boundaries. Set `APP_HOST` to the public hostname. Same-origin deployment is the default. If hosting the frontend separately, configure `FRONTEND_ORIGINS` and `FRONTEND_URL` explicitly and review cookie and HTTPS settings.

Keep API keys, database passwords and Rails secrets in environment variables or a secret manager. Review Git history for accidentally committed secrets and rotate any exposed credentials. Do not commit `.env` or Rails master keys.
