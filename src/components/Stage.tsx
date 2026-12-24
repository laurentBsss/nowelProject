import { ThreeCanvas } from "@remotion/three";
import React from "react";
import { useVideoConfig } from "remotion";
import * as THREE from "three";

/**
 * Suréchantillonnage : sans carte graphique, deux fois moins cher que l'anticrénelage
 * matériel. REMOTION_DRAFT=1 le coupe pour des essais plus rapides.
 */
const SUPERSAMPLE = process.env.REMOTION_DRAFT === "1" ? 1 : 1.5;

/** Toile 3D commune : même rendu des couleurs dans toutes les scènes. */
export const Stage: React.FC<{
  children: React.ReactNode;
  transparent?: boolean;
  /** Demi-définition, pour un arrière-plan destiné à être flouté. */
  half?: boolean;
}> = ({ children, transparent, half }) => {
  const { width, height } = useVideoConfig();
  const k = half ? 0.5 : 1;
  return (
    <ThreeCanvas
      width={width * k}
      height={height * k}
      shadows={{ type: THREE.PCFSoftShadowMap }}
      dpr={half ? 1 : SUPERSAMPLE}
      gl={{
        antialias: false,
        alpha: transparent,
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.15,
      }}
      style={{
        position: "absolute",
        scale: 1 / k,
        transformOrigin: "top left",
      }}
    >
      {children}
    </ThreeCanvas>
  );
};
