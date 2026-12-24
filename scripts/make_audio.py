# /// script
# requires-python = ">=3.10,<3.14"
# dependencies = ["piper-tts==1.9.2", "numpy", "scipy", "tinysoundfont"]
# [tool.uv]
# # tinysoundfont réclame pyaudio, à compiler et inutile ici.
# override-dependencies = ["pyaudio; sys_platform == 'never'"]
# ///
"""Génère la voix du message et sa synchro labiale ; avec --sons, toute la bande-son.

Usage : uv run scripts/make_audio.py <voix.onnx> [--prenoms A B...] [--sons <soundfont.sf2>]
"""
import argparse
import json
import re
import sys
import wave
from pathlib import Path

import numpy as np
import tinysoundfont
from piper_tts import PiperVoice, SynthesisConfig
from scipy.signal import butter, fftconvolve, resample_poly, sosfilt

cli = argparse.ArgumentParser()
cli.add_argument("voix")
cli.add_argument("--prenoms", nargs="+")
cli.add_argument("--sons")
args = cli.parse_args()

SR, FPS = 48000, 30
ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/audio"
rng = np.random.default_rng(24)


def band(x, lo, hi, sr=SR):
    return sosfilt(butter(2, [lo, hi], "band", fs=sr, output="sos"), x, axis=0)


def save(name, x, peak):
    x = x / np.abs(x).max() * peak
    with wave.open(str(OUT / name), "wb") as w:
        w.setnchannels(1 if x.ndim == 1 else 2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


def reverb(x, seconds, wet):
    n = int(seconds * SR)
    ir = rng.normal(size=(n, 2)) * np.exp(-6 * np.arange(n) / n)[:, None]
    ir = band(ir, 200, 6000)
    ir /= np.sqrt((ir**2).sum(0))
    st = x if x.ndim == 2 else np.stack([x, x], 1)
    tail = np.stack([fftconvolve(st[:, c], ir[:, c])[: len(st)] for c in (0, 1)], 1)
    return st + wet * tail


# ---------------------------------------------------------------- voix
voice = PiperVoice.load(args.voix)
PIERRE = 1
PITCH = 0.86  # ralentir la lecture grossit la voix (hauteur + formants)


def say(phonemes, length, noise=0.6):
    cfg = SynthesisConfig(speaker_id=PIERRE, length_scale=length * PITCH, noise_scale=noise)
    x = voice.phoneme_ids_to_audio(voice.phonemes_to_ids(phonemes), cfg)
    x = np.asarray(x[0] if isinstance(x, tuple) else x, float).squeeze()
    x = resample_poly(x, SR, int(voice.config.sample_rate * PITCH))
    loud = np.where(np.abs(x) > 0.02 * np.abs(x).max())[0]
    x = x[max(0, loud[0] - 480) : loud[-1] + 2400].copy()
    x[-1200:] *= np.linspace(1, 0, 1200)
    return x


def warm(x):
    x = x / np.abs(x).max()
    x = x + 0.5 * band(x, 90, 260) + 0.25 * band(x, 2500, 5500)
    env = np.sqrt(np.convolve(x**2, np.ones(2400) / 2400, "same")) + 1e-3
    return x * (np.maximum(env, 0.05) / 0.2) ** -0.35


def laugh():
    level = lambda s: np.sqrt(np.convolve(s**2, np.ones(960) / 960, "same"))
    parts = []
    for length, vol in ((2.3, 1), (2.2, 0.95), (3, 0.9)):
        ho = say(list("ˈɔːoː!"), length)
        low = level(band(ho, 150, 1100))  # coupe la queue soufflée de la voyelle
        ho = ho[: np.where(low > 0.25 * low.max())[0][-1]].copy()
        ho[-5760:] *= np.linspace(1, 0, 5760) ** 1.5
        ho[:2880] *= np.linspace(0, 1, 2880) ** 0.8
        n = int(0.09 * SR)  # le « h » expiré, fondu dans la voyelle
        breath = band(rng.normal(size=n), 350, 900) * np.hanning(n)
        x = np.concatenate([np.zeros(n * 2 // 3), ho])
        x[:n] += breath * 0.35 * np.abs(ho).max() / np.abs(breath).max()
        parts += [x * vol, np.zeros(int(0.08 * SR))]
    return np.concatenate(parts)


def sentence(text, length):
    gap = np.zeros(int(0.22 * SR))
    parts = []
    for p in voice.phonemize(text):
        parts += [say(p, length), gap]
    return np.concatenate(parts[:-1])


def lipsync(x):
    """[ouverture, étirement] de la bouche pour chaque image."""
    hop = SR // FPS
    low, high = band(x, 200, 1100), band(x, 1400, 3200)
    f = lambda s: np.array([np.sqrt((s[i : i + hop] ** 2).mean()) for i in range(0, len(s), hop)])
    a, l, h = f(x), f(low), f(high)
    opened = np.clip(a / np.percentile(a, 92), 0, 1) ** 0.7
    wide = np.clip(h / (l + 1e-4) * 1.6, 0, 1)
    k = [0.2, 0.6, 0.2]
    return [[round(float(o), 3), round(float(w), 3)] for o, w in zip(np.convolve(opened, k, "same"), np.convolve(wide, k, "same"))]


# Graphies phonétiques : sans elles, le « s » final est muet. À compléter au besoin.
PRONONCIATION = {"Mathis": "Matisse", "Curtis": "Curtisse"}
PRENOMS = ROOT / "src/prenoms.json"
names = args.prenoms or json.loads(PRENOMS.read_text())["prenoms"]
names = [n.strip().title() for n in names]
for n in names:
    if not re.fullmatch(r"[^\W\d_]+(?:[ '’-][^\W\d_]+)*", n):
        sys.exit(f"Prénom invalide : {n!r} (lettres, espaces, tirets et apostrophes seulement)")
spoken = [PRONONCIATION.get(n, n) for n in names]
spoken = " et ".join(filter(None, [", ".join(spoken[:-1]), spoken[-1]]))

# La suite démarre à 2,78 s, ou plus tard si les prénoms sont longs à dire :
# « decalage » retarde alors les gestes de ChristmasMessage.tsx. Au-delà de
# 4,6 s, le Père Noël parlerait encore pendant la scène du départ (seul son rire
# peut y déborder, hors champ).
for length in (1.05, 0.95, 0.85, 0.75):
    greeting = sentence(f"Joyeux Noël, {spoken} !", length)
    end = len(greeting) / SR
    if end <= 4.35:
        break
else:
    sys.exit("Trop de prénoms : le message ne tient pas dans la scène. Rien n'a été modifié.")
start = max(2.78, end + 0.25)
greeting = np.pad(greeting, (0, int(start * SR) - len(greeting)))
message = warm(
    np.concatenate(
        [
            greeting,
            sentence(f"Je {'te' if len(names) == 1 else 'vous'} souhaite plein de bonheur, de cadeaux, et surtout beaucoup de magie !", 0.98),
            np.zeros(int(0.12 * SR)),
            laugh(),
        ]
    )
)
LIPSYNC = ROOT / "src/audio/lipsync.json"
sync = {**json.loads(LIPSYNC.read_text()), "message": lipsync(message)}
save("voix-message.wav", reverb(np.pad(message, (0, SR // 2)), 0.5, 0.10), 0.95)
if args.sons:
    ho = warm(laugh())
    sync["hohoho"] = lipsync(ho)
    save("voix-hohoho.wav", reverb(np.pad(ho, (0, SR // 2)), 0.5, 0.10), 0.95)
LIPSYNC.write_text(json.dumps(sync))
timing = {"debut": round(1.24 * length, 2), "fin": round(end, 2), "decalage": round(start - 2.78, 2)}
PRENOMS.write_text(json.dumps({"prenoms": names, **timing}, ensure_ascii=False) + "\n")
print(f"Prénoms : {', '.join(names)} (message de {len(message) / SR:.1f} s)")
if not args.sons:
    sys.exit()

# ------------------------------------------------------------- musique
# « Jingle Bells » (J. Pierpont, 1857, domaine public), arrangement original.
# 96 à la noire : une mesure = 2,5 s, donc 12 mesures = 30 s et chaque scène
# commence sur un premier temps.
BEAT = 60 / 96
PIANO, CELESTA, GLOCK, STRINGS, HARP = range(5)
events = []


def note(ch, beat, dur, key, vel):
    t = beat * BEAT + rng.uniform(0, 0.008)
    events.append((t, 1, ch, key, vel))
    events.append((t + dur * BEAT, 0, ch, key, 0))


def melody(ch, start, seq, vel, shift=0):
    for key, dur in seq:
        if key:
            note(ch, start, dur, key + shift, vel)
        start += dur


C, F, G, Am, Dm = (48, 64, 67, 72), (41, 65, 69, 72), (43, 62, 67, 71), (45, 64, 69, 72), (50, 65, 69, 74)
bars = [C, C, F, G, Am, F, C, G, C, C, F, C]
for b, (bass, *tri) in enumerate(bars):
    soft, last = 4 <= b < 8, b == 11
    lively = 8 <= b < 11
    note(PIANO, b * 4, 4, bass, 62 if soft else 74)
    for k in tri:
        note(STRINGS, b * 4, 4.2, k, 50 if soft else 66)
    if not last:
        for i in range(8):  # arpège de piano
            note(PIANO, b * 4 + i / 2, 0.9, (tri + tri[1:2])[i % 4], (44 if soft else 58) + (6 if i % 4 == 0 else 0))
    if lively:
        note(PIANO, b * 4 + 2, 1.5, bass + 7, 66)

verse = [(67, 1), (76, 1), (74, 1), (72, 1), (67, 3), (67, 0.5), (67, 0.5), (69, 1), (77, 1), (76, 1), (74, 1), (71, 4)]
melody(CELESTA, 0, verse, 100, 12)
melody(PIANO, 0, verse, 68)
melody(CELESTA, 16, [(0, 2), (76, 1), (72, 1), (0, 2), (69, 1), (72, 1), (0, 2), (67, 1), (72, 1), (0, 1), (74, 1), (79, 1), (83, 1)], 66, 12)
chorus = [(76, 1), (76, 1), (76, 2), (76, 1), (76, 1), (76, 2), (76, 1), (79, 1), (72, 1.5), (74, 0.5), (76, 4)]
melody(GLOCK, 32, chorus, 96, 12)
melody(CELESTA, 32, chorus, 100, 12)
melody(PIANO, 32, chorus, 84)
for i, k in enumerate((60, 64, 67, 72, 76, 79, 84, 88, 91, 96)):  # harpe finale
    note(HARP, 44 + i * 0.14, 3, k, 78)
for b in range(48):  # grelots, plus discrets sous le message
    v = 36 if 16 <= b < 32 else 78
    if b < 46:
        note(9, b, 0.4, 83, v)
        if b >= 32:
            note(9, b + 0.5, 0.3, 83, 52)


def render(evts, seconds):
    s = tinysoundfont.Synth(samplerate=SR, gain=-6)
    sf = s.sfload(args.sons)
    for ch, prog in ((PIANO, 0), (CELESTA, 8), (GLOCK, 9), (STRINGS, 48), (HARP, 46)):
        s.program_select(ch, sf, 0, prog)
    s.program_select(9, sf, 128, 0, True)
    out, pos = [], 0
    for t, on, ch, key, vel in sorted(evts):
        n = int(t * SR) - pos
        if n > 0:
            out.append(np.frombuffer(bytes(s.generate(n)), np.float32).copy())
            pos += n
        if on:
            s.noteon(ch, key, vel)
        else:
            s.noteoff(ch, key)
    out.append(np.frombuffer(bytes(s.generate(int(seconds * SR) - pos)), np.float32).copy())
    return np.concatenate(out).reshape(-1, 2).astype(float)


music = reverb(render([e for e in events if e[0] < 29.9], 30), 1.8, 0.22)
save("musique.wav", music, 0.9)

# ----------------------------------------------------- bruitage décollage
events.clear()
for i, k in enumerate([60 + 12 * o + d for o in range(4) for d in (0, 2, 4, 7, 9)]):
    note(CELESTA, i * 0.13, 1.2, k, 60 + i)
    note(HARP, i * 0.13, 1.5, k, 70)
for i in range(24):
    note(9, i * 0.17, 0.2, 83, 90)
t = np.arange(4 * SR) / SR
wind = rng.normal(size=(4 * SR, 2))
swell = np.interp(t, [0, 1.3, 2.2, 4], [0, 1, 0.5, 0])[:, None]
whoosh = band(wind, 250, 1400) * swell
sfx = reverb(render(events, 4), 1.8, 0.4)
save("decollage.wav", sfx / np.abs(sfx).max() + 0.35 * whoosh / np.abs(whoosh).max(), 0.8)
