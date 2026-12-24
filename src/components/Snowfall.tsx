import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import { addLight, glowTexture, seeded } from "../utils/geometry";

const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Neige en volume : chaque flocon boucle dans la boîte [largeur, hauteur, profondeur]. */
export const Snowfall: React.FC<{
  box: [number, number, number];
  center?: [number, number, number];
  count?: number;
  size?: number;
  drift?: [number, number];
}> = ({ box, center = [0, 0, 0], count = 900, size = 0.09, drift = [0.006, 0] }) => {
  const frame = useCurrentFrame();
  const flakes = useMemo(() => {
    const rnd = seeded("snow");
    return Array.from({ length: count }, () => [rnd(), rnd(), rnd(), rnd()]);
  }, [count]);
  const positions = useMemo(() => new Float32Array(count * 3), [count]);
  flakes.forEach(([a, b, c, d], i) => {
    const sway = Math.sin(frame * 0.03 + d * 20) * 0.25;
    positions[i * 3] = mod(a * box[0] + frame * drift[0] + sway, box[0]) - box[0] / 2;
    positions[i * 3 + 1] = mod(b * box[1] - frame * (0.018 + 0.018 * d), box[1]) - box[1] / 2;
    positions[i * 3 + 2] = mod(c * box[2] + frame * drift[1], box[2]) - box[2] / 2;
  });
  return (
    <points position={center} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute
          key={frame}
          attach="attributes-position"
          args={[positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        map={glowTexture}
        color="#eef4ff"
        size={size}
        transparent
        opacity={0.95}
        depthWrite={false}
        {...addLight}
      />
    </points>
  );
};
