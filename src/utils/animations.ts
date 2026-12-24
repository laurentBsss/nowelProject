import { Easing, interpolate } from "remotion";
import lipsync from "../audio/lipsync.json";

/** Interpolation bornée et adoucie. */
export const ease = (
  frame: number,
  input: readonly number[],
  output: readonly number[],
) =>
  interpolate(frame, input, output, {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

/** Mélange deux listes de nombres (poses). */
export const mix = <T extends readonly number[]>(a: T, b: T, k: number) =>
  a.map((v, i) => v + (b[i] - v) * k) as unknown as T;

/** Paupières : 0 = ouvertes, 1 = fermées. */
export const blink = (frame: number, at: readonly number[]) =>
  Math.max(0, ...at.map((t) => 1 - Math.abs(frame - t) / 3));

/** [ouverture, étirement] de la bouche, mesurés sur la voix. */
export const mouthAt = (
  voice: keyof typeof lipsync,
  frame: number,
): readonly [number, number] => {
  const [open, wide] = lipsync[voice][frame] ?? [0, 0.5];
  return [open, wide];
};
