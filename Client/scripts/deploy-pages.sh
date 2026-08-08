#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

REMOTE_URL="$(git remote get-url origin 2>/dev/null || true)"
if [[ -z "$REMOTE_URL" ]]; then
  echo "error: git remote 'origin' is not set" >&2
  exit 1
fi

echo "Building Pages bundle…"
npm run build:pages

if [[ ! -d dist-pages ]] || [[ -z "$(ls -A dist-pages 2>/dev/null || true)" ]]; then
  echo "error: dist-pages/ is missing or empty after build" >&2
  exit 1
fi

DEPLOY="$(mktemp -d)"
cleanup() {
  rm -rf "$DEPLOY"
}
trap cleanup EXIT

cp -R dist-pages/. "$DEPLOY/"
touch "$DEPLOY/.nojekyll"

git -C "$DEPLOY" init -b gh-pages
git -C "$DEPLOY" add -A

AUTHOR_NAME="$(git -C "$ROOT" config user.name 2>/dev/null || echo "Tabnest Deploy")"
AUTHOR_EMAIL="$(git -C "$ROOT" config user.email 2>/dev/null || echo "deploy@localhost")"

git -C "$DEPLOY" \
  -c user.name="$AUTHOR_NAME" \
  -c user.email="$AUTHOR_EMAIL" \
  commit -m "Deploy Tabnest to GitHub Pages"

git -C "$DEPLOY" remote add origin "$REMOTE_URL"
echo "Pushing to origin gh-pages…"
git -C "$DEPLOY" push -f origin gh-pages

echo "Done. Site: https://Msiddhesh008.github.io/Tabnest/"
