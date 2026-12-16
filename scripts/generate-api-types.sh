#!/usr/bin/env bash
# Regenerates the web's API types from the API's OpenAPI schema.
# Needs no server and no database: the schema comes from app.openapi().
# Writes apps/web/src/api/schema.d.ts, which is committed and never edited by hand.
set -euo pipefail

root="$(cd "$(dirname "$0")/.." && pwd)"
schema="$(mktemp)"
trap 'rm -f "$schema"' EXIT

(cd "$root/apps/api" && uv run --quiet python -m scripts.export_openapi) > "$schema"

cd "$root/apps/web"
npx openapi-typescript "$schema" --output src/api/schema.d.ts
npx prettier --write --log-level warn src/api/schema.d.ts

echo "Generated apps/web/src/api/schema.d.ts"
