#!/usr/bin/env bash
set -euo pipefail

image="${1:?Pass the image name}"
temp_dir="$(mktemp -d)"
container=""
cleanup() {
  result=$?
  if [[ -n "$container" ]]; then
    if (( result != 0 )); then docker logs "$container" || true; fi
    docker rm -f "$container" >/dev/null || true
  fi
  rm -rf "$temp_dir"
  exit "$result"
}
trap cleanup EXIT

# CI supplies a PostgreSQL service on the host. This database is disposable.
container="$(docker run -d --network host \
  -e DATABASE_URL=postgres://postgres:postgres@localhost:5432/dotameta_smoke \
  -e SECRET_KEY_BASE="$(openssl rand -hex 64)" \
  -e APP_HOST=localhost -e FORCE_SSL=false "$image" \
  ./bin/rails server -b 0.0.0.0 -p 3001)"
base="http://localhost:3001"
for attempt in $(seq 1 60); do
  if curl -fsS "$base/up" >/dev/null; then break; fi
  sleep 2
done
curl -fsS "$base/" >"$temp_dir/index.html"
grep -q '/spa/assets/' "$temp_dir/index.html"
curl -fsS "$base/api/draft/pro-stats" >/dev/null

token="$(curl -fsS -c "$temp_dir/cookies" "$base/api/csrf" | python3 -c 'import json,sys; print(json.load(sys.stdin)["csrf_token"])')"
status="$(curl -sS -o /dev/null -w '%{http_code}' -b "$temp_dir/cookies" -H 'Content-Type: application/json' -d '{}' "$base/api/auth/login")"
[[ "$status" == 422 ]]
status="$(curl -sS -o "$temp_dir/register.json" -w '%{http_code}' -b "$temp_dir/cookies" -c "$temp_dir/cookies" \
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $token" \
  -d '{"email":"smoke@example.com","username":"smoke","password":"smoke-test-password","password_confirmation":"smoke-test-password"}' \
  "$base/api/auth/register")"
[[ "$status" == 201 ]]
curl -fsS -b "$temp_dir/cookies" "$base/api/auth/status" | python3 -c 'import json,sys; assert json.load(sys.stdin)["authenticated"]'
token="$(curl -fsS -b "$temp_dir/cookies" -c "$temp_dir/cookies" "$base/api/csrf" | python3 -c 'import json,sys; print(json.load(sys.stdin)["csrf_token"])')"
curl -fsS -X DELETE -b "$temp_dir/cookies" -c "$temp_dir/cookies" -H "X-CSRF-Token: $token" "$base/api/auth/logout" >/dev/null
echo "Production smoke test passed"
