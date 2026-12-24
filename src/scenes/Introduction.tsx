import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Camera } from "../components/Camera";
import { Lighting } from "../components/Lighting";
import { Moon, Sky } from "../components/Sky";
import { Snowfall } from "../components/Snowfall";
import { Stage } from "../components/Stage";
import { Village } from "../components/Village";
import { CROSSFADE, SCENES } from "../utils/timing";

/** Survol du village, puis descente dans la rue vers la maison illuminée. */
export const Introduction: React.FC = () => {
  const frame = useCurrentFrame();
  const move = (a: number, b: number) =>
    interpolate(frame, [0, SCENES.introduction + CROSSFADE], [a, b], {
      easing: Easing.inOut(Easing.sin),
    });
  return (
    <Stage>
      <fog attach="fog" args={["#33478a", 22, 120]} />
      <Sky />
      <Moon position={[-34, 46, -130]} size={13} />
      <Camera from={[move(5, 0.3), move(8.5, 2), move(33, 7.5)]} to={[move(-1, 0), move(3.6, 2.6), -12]} fov={38} />
      <Lighting target={[0, 0, 0]} warm={0.9} moon={2.6} moonFrom={[-14, 22, 6]} warmFrom={[10, 12, 20]} shadowSize={16} />
      <Village />
      <Snowfall box={[34, 18, 46]} center={[0, 7, 8]} count={2600} size={0.13} />
    </Stage>
  );
};
