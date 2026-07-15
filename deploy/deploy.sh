#!/usr/bin/env bash
# One-command deploy helper for the MDM platform.
# Usage: ./deploy/deploy.sh [up|down|logs|rebuild]
set -euo pipefail

cd "$(dirname "$0")/.."

cmd="${1:-up}"

case "$cmd" in
  up)
    echo "→ Building and starting MDM platform (db + api + web)..."
    docker compose up -d --build
    echo ""
    echo "✓ Started."
    echo "  Web admin : http://localhost:8088   (admin / Admin@123)"
    echo "  API docs  : http://localhost:8080/api/docs"
    echo "  Health    : http://localhost:8080/health"
    ;;
  down)
    docker compose down
    ;;
  wipe)
    echo "→ Stopping and removing volumes (this deletes all data)..."
    docker compose down -v
    ;;
  logs)
    docker compose logs -f "${2:-}"
    ;;
  rebuild)
    docker compose up -d --build --force-recreate
    ;;
  *)
    echo "Usage: $0 [up|down|wipe|logs|rebuild]"
    exit 1
    ;;
esac
