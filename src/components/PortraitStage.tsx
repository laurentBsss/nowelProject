import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ease } from "../utils/animations";
import { CROSSFADE, SCENES } from "../utils/timing";
import { Camera } from "./Camera";
import { Lighting } from "./Lighting";
import { Moon, Sky } from "./Sky";
import { Snowfall } from "./Snowfall";
import { Stage } from "./Stage";
import { Village } from "./Village";

/** Le Père Noël se tient dans la rue du village. */
const Z = 9;

/**
 * Plan rapproché, commun aux scènes 2 et 3 : l'image locale 0 est le début du
 * fondu de la scène 2, la caméra avance donc sans rupture de l'une à l'autre.
 * Le village est rendu à part et flouté : profondeur de champ à peu de frais.
 */
export const PortraitStage: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const end = CROSSFADE + SCENES.arrival + SCENES.message;
  const drift = 0.14 * Math.sin(frame * 0.012);
  const distance = ease(frame, [0, CROSSFADE + SCENES.arrival, CROSSFADE + SCENES.arrival + 60, end], [4.1, 3.75, 3.2, 2.95]);
  const height = ease(frame, [0, end], [1.42, 1.52]);
  const aim = ease(frame, [CROSSFADE + 100, CROSSFADE + SCENES.arrival + 60], [1.27, 1.4]);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ filter: "blur(6px)", scale: 1.03 }}>
        <Stage half>
          <fog attach="fog" args={["#33478a", 22, 120]} />
          <Sky />
          <Moon position={[-27, 34, -110]} size={11} />
          <Camera from={[drift, height, Z + distance]} to={[0, aim + 0.25, Z - 1]} fov={30} />
          <Lighting target={[0, 0, 0]} warm={0.9} moon={2.6} moonFrom={[-14, 22, 6]} warmFrom={[10, 12, 20]} shadowSize={16} />
          <Village />
          <Snowfall box={[20, 10, 20]} center={[0, 4, 0]} count={900} size={0.12} />
        </Stage>
      </AbsoluteFill>
      <Stage transparent>
        <Camera from={[drift, height, Z + distance]} to={[0, aim, Z]} fov={30} />
        <Lighting target={[0, 1.2, Z]} warm={2.5} moon={3} moonFrom={[-4, 4, -4]} warmFrom={[2.6, 2.6, 5]} shadowSize={2} />
        <group position={[0, 0, Z]}>{children}</group>
        <Snowfall box={[6, 4, 5]} center={[0, 1.5, Z]} count={170} size={0.05} drift={[0.003, 0]} />
      </Stage>
    </AbsoluteFill>
  );
};
