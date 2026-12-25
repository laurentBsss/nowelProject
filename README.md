# Joyeux Noël

Film d'animation 3D de 30 s (900 images, 1920 x 1080, 30 i/s) réalisé avec Remotion et React Three Fiber. Le Père Noël y souhaite un joyeux Noël en disant le ou les prénoms de votre choix.

![Le Père Noël et le renne au nez rouge dans le village enneigé](docs/pere-noel.jpg)

![Le titre de fin « Joyeux Noël Anatole » dans le ciel étoilé](docs/titre.jpg)

## Installation

À installer vous-même :

| Outil | Version | Utilité |
| --- | --- | --- |
| [Node.js](https://nodejs.org/) (avec npm) | 20.19 et plus en version 20, 22.13 et plus en version 22, ou 24 et plus | Aperçu et rendu |
| [uv](https://docs.astral.sh/uv/) | Pas de minimum fixé (testé avec 0.13.13) | Changer les prénoms |
| bash, curl, git | Pas de minimum fixé | Scripts, téléchargement de la voix, récupération du projet |

Sous Windows, passez par WSL.

Installé automatiquement :

| Technologie | Version | Installée par |
| --- | --- | --- |
| Remotion | 4.0.551 | `npm install` |
| React | 19.3.1 | `npm install` |
| Three.js | 0.180 | `npm install` |
| React Three Fiber | 9.8.2 et plus (version 9) | `npm install` |
| TypeScript | 5.9.3 | `npm install` |
| Python | 3.10 à 3.13 | uv, s'il n'est pas déjà présent |
| Piper (`piper-tts`), la voix | 1.9.2 | uv |
| NumPy, SciPy, tinysoundfont | Pas de version fixée | uv |

Remotion fournit aussi FFmpeg et télécharge son propre navigateur Chrome s'il n'en trouve pas : rien à installer pour eux.

```console
git clone git@github.com:laurentBsss/nowelProject.git
cd nowelProject
npm install
```

## Créer la vidéo avec le prénom d'origine

Le projet est livré avec le prénom **Anatole**, voix comprise. Il n'y a rien à régler :

```console
npm run dev       # facultatif : aperçu dans Remotion Studio (Ctrl+C pour quitter)
npm run render    # crée out/joyeux-noel-anatole.mp4
```

## Créer la vidéo avec d'autres prénoms

**1. Choisir les prénoms**, séparés par des espaces. Mettez des guillemets autour d'un prénom qui contient une espace :

```console
npm run prenoms Louise                  # un seul prénom
npm run prenoms Hugo Manon              # plusieurs prénoms
npm run prenoms Zoé "Marie Lou"         # prénom composé avec une espace
```

**2. Créer la vidéo :**

```console
npm run render    # par exemple out/joyeux-noel-hugo-manon.mp4
```

À savoir :

- La liste est **remplacée** à chaque fois. Pour ajouter Manon à Hugo, redonnez les deux : `npm run prenoms Hugo Manon`. Pour revenir au film d'origine : `npm run prenoms Anatole`.
- La commande refait la voix, la synchro labiale, les gestes et le titre, puis supprime de `out/parts` les morceaux périmés. Elle ne lance pas le rendu.
- Au premier usage, elle télécharge la voix (77 Mo) dans `.voix`.
- Elle refuse, sans rien modifier, une liste trop longue à dire.
- Si un prénom est mal prononcé, ajoutez sa graphie phonétique à `PRONONCIATION` dans `scripts/make_audio.py`, puis relancez la commande.

## Rendu et développement

- `npm run render` procède scène par scène et reprend après une interruption. **Après une modification du code, supprimez `out/parts`** pour tout recalculer.
- Le rendu utilise `vulkan` (logiciel, stable sous WSL). Avec une vraie carte graphique ou sur Mac : `GL=angle npm run render`, bien plus rapide.
- Rythme et durées : `src/utils/timing.ts` (le projet refuse de dépasser 900 images).
- Vérifier le code : `npm run lint`.

## Problèmes possibles

### En changeant les prénoms

| Message ou symptôme | Cause | Solution |
| --- | --- | --- |
| `Il faut installer uv` | uv est absent ou introuvable. | Installez [uv](https://docs.astral.sh/uv/), puis rouvrez le terminal. |
| `Prénom invalide` | Le prénom contient un chiffre ou un symbole. | Gardez seulement lettres, espaces, tirets et apostrophes. |
| `Trop de prénoms` | La liste est trop longue à dire. | Retirez un prénom ou faites plusieurs vidéos. |
| `Échec : prénoms inchangés`, sans autre erreur au-dessus | La génération de la voix a planté. | Relancez la même commande. |
| Erreur `curl` | Le téléchargement de la voix a échoué. | Vérifiez la connexion, puis relancez. |
| « Marie Lou » devient deux prénoms | Il manque les guillemets. | `npm run prenoms "Marie Lou"` |
| Prénom mal prononcé (« s » final muet, par exemple) | La voix suit les règles de lecture du français. | Complétez `PRONONCIATION` dans `scripts/make_audio.py`, puis relancez. |

### En créant la vidéo

| Message ou symptôme | Cause | Solution |
| --- | --- | --- |
| La vidéo montre une ancienne version | Des morceaux déjà calculés ont été réutilisés. | `rm -rf out/parts`, puis `npm run render`. |
| Le rendu est très long | Sans carte graphique, tout est calculé par le processeur : plusieurs minutes par morceau, pour 6 morceaux. | Patientez, ou essayez `GL=angle npm run render` avec une vraie carte graphique. |
| Le rendu s'arrête en route | Interruption, mémoire ou processeur saturés. | Fermez les autres applications et relancez : les morceaux terminés sont gardés. |
| Erreur de délai dépassé (`timeout`) | La machine est trop chargée. | Même solution ; au besoin, passez `--concurrency=2` à `1` dans `scripts/render.sh`. |
| Erreur WebGL ou image 3D noire | Le mode graphique ne convient pas à la machine. | Essayez l'autre mode : `GL=angle npm run render` ou `GL=vulkan npm run render`. |
| Chrome ne démarre pas sous Linux ou WSL (`error while loading shared libraries`) | Il manque des bibliothèques système. | Installez les [dépendances Linux de Remotion](https://www.remotion.dev/docs/miscellaneous/linux-dependencies). |

Une vidéo portant les mêmes prénoms est **écrasée** à chaque rendu : copiez-la ailleurs pour la garder.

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
