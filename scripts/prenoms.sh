#!/bin/bash
# Change les prénoms du film : npm run prenoms Mathis Curtis
set -euo pipefail
cd "$(dirname "$0")/.."
[ $# -gt 0 ] || { echo "Usage : npm run prenoms Prénom [Prénom...]" >&2; exit 1; }
command -v uv > /dev/null || { echo "Il faut installer uv : https://docs.astral.sh/uv/" >&2; exit 1; }

VOIX=.voix/fr_FR-upmc-medium.onnx
mkdir -p .voix
for f in "$VOIX.json" "$VOIX"; do
  [ -f "$f" ] && continue
  echo "Téléchargement de $(basename "$f") (une seule fois)..."
  curl -fsSL -o "$f.tmp" "https://huggingface.co/rhasspy/piper-voices/resolve/main/fr/fr_FR/upmc/medium/$(basename "$f")"
  mv "$f.tmp" "$f"
done

uv run -q scripts/make_audio.py "$VOIX" --prenoms "$@" || {
  echo "Échec : prénoms inchangés. Sans message d'erreur au-dessus, c'est un plantage : relancez." >&2
  exit 1
}
# Seuls ces morceaux du rendu contiennent les prénoms (voix, message, fondu, titre).
rm -f out/parts/{son.wav,300-449.mp4,450-599.mp4,600-749.mp4,750-899.mp4}
echo "Aperçu : npm run dev   Vidéo : npm run render"
