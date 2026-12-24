import React from "react";
import { addLight, glowTexture } from "../utils/geometry";

/** Halo additif toujours face à la caméra. */
export const Glow: React.FC<{
  position?: [number, number, number];
  size: number;
  color: string;
  opacity?: number;
}> = ({ position, size, color, opacity = 1 }) => (
  <sprite position={position} scale={size}>
    <spriteMaterial
      map={glowTexture}
      color={color}
      opacity={opacity}
      {...addLight}
      depthWrite={false}
      fog={false}
    />
  </sprite>
);
