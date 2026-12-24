#!/bin/bash
# Son et scènes rendus séparément puis assemblés : tout rendre d'un bloc sature
# le processeur et fait expirer l'extraction audio. Relancer reprend où on en était ;
# après une modification, supprimer d'abord out/parts.
set -euo pipefail
cd "$(dirname "$0")/.."
GL="${GL:-vulkan}"
PARTS=out/parts
OUT="out/joyeux-noel-$(node -p 'require("./src/prenoms.json").prenoms.join("-").normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}]+/gu, "-")').mp4"
mkdir -p "$PARTS"

render() { # fichier, options...
  local file=$1
  shift
  [ -f "$PARTS/$file" ] && return
  npx remotion render JoyeuxNoel "$PARTS/tmp-$file" --gl="$GL" "$@"
  mv "$PARTS/tmp-$file" "$PARTS/$file"
}

render son.wav --codec=wav --concurrency=1
: > "$PARTS/liste.txt"
for range in 0-149 150-299 300-449 450-599 600-749 750-899; do
  render "$range.mp4" --frames="$range" --muted --codec=h264 --crf=18 --color-space=bt709 --concurrency=2 --timeout=120000
  echo "file '$range.mp4'" >> "$PARTS/liste.txt"
done
npx remotion ffmpeg -y -loglevel error -f concat -i "$PARTS/liste.txt" -i "$PARTS/son.wav" \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t 30 -movflags +faststart \
  "$OUT"
echo "Terminé : $OUT"
