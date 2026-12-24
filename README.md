# Joyeux Noël

Film d'animation 3D de 30 s (900 images, 1920 x 1080, 30 i/s) réalisé avec Remotion et React Three Fiber.

```console
npm install
npm run dev       # prévisualisation dans Remotion Studio
npm run render    # out/joyeux-noel-<prénoms>.mp4
npm run lint
```

- `npm run render` procède scène par scène et reprend après une interruption. **Après une modification, supprimez `out/parts`** pour tout recalculer.
- Le rendu utilise `vulkan` (logiciel, stable sous WSL). Avec une vraie carte graphique ou sur Mac : `GL=angle npm run render`, bien plus rapide.
- Rythme et durées : `src/utils/timing.ts` (le projet refuse de dépasser 900 images).

## Changer les prénoms

```console
npm run prenoms Anatole
npm run prenoms Mathis Curtis "Jean Paul"
```

La commande (qui demande [uv](https://docs.astral.sh/uv/)) refait la voix, la synchro labiale, les gestes et le titre, puis supprime de `out/parts` les morceaux périmés. Elle ne lance pas le rendu. Au premier usage, elle télécharge la voix (77 Mo) dans `.voix`. Elle refuse, sans rien modifier, une liste trop longue à dire. Si un prénom est mal prononcé, ajoutez sa graphie phonétique à `PRONONCIATION` dans `scripts/make_audio.py`.

## Régénérer la bande-son

Tout est produit en local, sans clé API :

```console
uv run scripts/make_audio.py fr_FR-upmc-medium.onnx --sons GeneralUser-GS.sf2
```

- Voix : https://huggingface.co/rhasspy/piper-voices (fichiers `.onnx` et `.onnx.json` de `fr/fr_FR/upmc/medium`)
- Sons : https://github.com/mrbumpy409/GeneralUser-GS

Le script écrit aussi `src/audio/lipsync.json`, qui anime la bouche.

## Crédits

- Musique : « Jingle Bells » (J. Pierpont, 1857, domaine public), arrangement original.
- Sons d'instruments : GeneralUser GS (utilisation musicale libre).
- Voix : modèle Piper « upmc / Pierre », données UPMC MaryTTS, CC BY-SA 4.0.
- Police : Mountains of Christmas (Apache 2.0).
