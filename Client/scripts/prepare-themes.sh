#!/usr/bin/env bash
# Prepare ALL wallpapers from assets/ into src/assets/themes + generate themes.ts
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$ROOT/assets"
DEST="$ROOT/src/assets/themes"
OUT_TS="$ROOT/src/data/themes.ts"

mkdir -p "$DEST"

# Humanize: strip resolution/id suffixes, title-case words
humanize() {
  local base="$1"
  # remove extension already done; strip trailing -digits patterns
  base=$(echo "$base" | sed -E 's/-[0-9]+x[0-9]+-[0-9]+$//' | sed -E 's/-[0-9]+x[0-9]+$//')
  # replace hyphens/underscores with spaces
  base=$(echo "$base" | tr '_-' '  ')
  # collapse spaces
  base=$(echo "$base" | sed -E 's/ +/ /g' | sed -E 's/^ //;s/ $//')
  # title case
  echo "$base" | awk '{for(i=1;i<=NF;i++){ $i=toupper(substr($i,1,1)) tolower(substr($i,2)) }}1'
}

slugify() {
  local base="$1"
  echo "$base" | tr '[:upper:]' '[:lower:]' | sed -E 's/\.(jpe?g|png)$//' | sed -E 's/[^a-z0-9]+/-/g' | sed -E 's/^-+|-+$//g' | cut -c1-64
}

IMPORTS=""
ENTRIES=""
COUNT=0

shopt -s nullglob
files=("$SRC"/*.{jpg,JPG,jpeg,JPEG,png,PNG})
# Also pick up files without brace if shell doesn't expand
if [[ ${#files[@]} -eq 0 ]]; then
  while IFS= read -r -d '' f; do
    files+=("$f")
  done < <(find "$SRC" -maxdepth 1 -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' \) -print0 | sort -z)
fi

# Stable sort by basename
IFS=$'\n' sorted=($(printf '%s\n' "${files[@]}" | sort -f))
unset IFS

for src in "${sorted[@]}"; do
  [[ -f "$src" ]] || continue
  filename=$(basename "$src")
  id=$(slugify "$filename")
  name=$(humanize "$(echo "$filename" | sed -E 's/\.(jpe?g|png|JPG|JPEG|PNG)$//')")
  dir="$DEST/$id"
  mkdir -p "$dir"

  echo "Preparing $id — $name"
  sips -s format jpeg -Z 1920 "$src" --out "$dir/full.jpg" >/dev/null
  sips -s format jpeg -Z 400 "$src" --out "$dir/thumb.jpg" >/dev/null

  safe_id=$(echo "$id" | sed 's/-/_/g' | sed -E 's/^([0-9])/t\1/')
  IMPORTS+="import ${safe_id}Thumb from '@/assets/themes/${id}/thumb.jpg'
import ${safe_id}Full from '@/assets/themes/${id}/full.jpg'
"
  # escape quotes in name
  name_esc=$(echo "$name" | sed 's/"/\\"/g')
  ENTRIES+="  { id: \"${id}\", name: \"${name_esc}\", thumb: ${safe_id}Thumb, full: ${safe_id}Full },
"
  COUNT=$((COUNT + 1))
done

cat > "$OUT_TS" <<EOF
${IMPORTS}
export interface ThemePreset {
  id: string
  name: string
  thumb: string
  full: string
}

/** All starter wallpapers prepared from /assets. */
export const THEME_PRESETS: ThemePreset[] = [
${ENTRIES}]
EOF

echo "Done. $COUNT themes → $DEST"
echo "Wrote $OUT_TS"
du -sh "$DEST"
