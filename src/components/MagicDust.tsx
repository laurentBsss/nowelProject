import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { addLight, glowTexture, seeded } from "../utils/geometry";

type Point = readonly [number, number, number];

/** Étincelles semées le long d'une trajectoire entre deux images. */
export const MagicDust: React.FC<{
  path: (frame: number) => Point;
  from: number;
  to: number;
  count: number;
  life: number;
  spread: number;
  /** Vitesse d'éjection par image. */
  burst?: number;
  size: number;
  color?: string;
}> = ({ path, from, to, count, life, spread, burst = 0, size, color = "#ffd46b" }) => {
  const frame = useCurrentFrame();
  const seeds = useMemo(() => {
    const rnd = seeded("dust");
    return Array.from({ length: count }, () => Array.from({ length: 7 }, () => rnd()));
  }, [count]);
  const { position, colors } = useMemo(() => {
    const position = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const base = new THREE.Color(color);
    seeds.forEach(([b, x, y, z, l, s, w], i) => {
      const birth = from + b * (to - from);
      const age = frame - birth;
      const t = age / (life * (0.5 + 0.5 * l));
      if (t < 0 || t > 1) return;
      const p = path(birth);
      const reach = spread + burst * age * (1 - 0.4 * t);
      position[i * 3] = p[0] + (x - 0.5) * 2 * reach;
      position[i * 3 + 1] = p[1] + (y - 0.5) * 2 * reach - 0.00035 * age * age;
      position[i * 3 + 2] = p[2] + (z - 0.5) * 2 * reach;
      const k = Math.max(0, (1 - t) * (0.55 + 0.6 * Math.sin(age * 0.6 + s * 20)) * 1.1);
      const white = w > 0.85 ? 1 : 0;
      colors[i * 3] = k * Math.max(base.r, white);
      colors[i * 3 + 1] = k * Math.max(base.g, white);
      colors[i * 3 + 2] = k * Math.max(base.b, white);
    });
    return { position, colors };
  }, [frame, seeds, count, color, from, to, life, path, spread, burst]);
  return (
    <points frustumCulled={false}>
      <bufferGeometry key={frame}>
        <bufferAttribute attach="attributes-position" args={[position, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={glowTexture}
        vertexColors
        size={size}
        transparent
        depthWrite={false}
        {...addLight}
        fog={false}
      />
    </points>
  );
};
