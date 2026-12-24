import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import * as THREE from "three";
import { Camera } from "../components/Camera";
import { ChristmasText } from "../components/ChristmasText";
import { Lighting } from "../components/Lighting";
import { MagicDust } from "../components/MagicDust";
import { NEUTRAL, Santa } from "../components/Santa";
import { Moon, Sky } from "../components/Sky";
import { SEAT_Y } from "../components/Sleigh";
import { SleighTeam } from "../components/SleighTeam";
import { Snowfall } from "../components/Snowfall";
import { Stage } from "../components/Stage";
import { ease } from "../utils/animations";
import { puffTexture, seeded, v } from "../utils/geometry";
import { CROSSFADE, SCENES } from "../utils/timing";

/** De la gauche du cadre jusque derrière le banc de nuages, devant la lune. */
const route = new THREE.CatmullRomCurve3([
  v(-11, 3.5, 0),
  v(-6, 7, -11),
  v(3, 17, -46),
  v(17, 27, -80),
  v(27, 28, -112),
  v(34, 23, -138),
]);
const GONE = 88;
const progress = (s: number) => ease(s, [-CROSSFADE - 16, GONE], [0, 1]);
const trail = (frame: number) => {
  const p = route.getPointAt(progress(frame - CROSSFADE));
  return [p.x, p.y, p.z] as const;
};

const Cloud: React.FC<{
  position: [number, number, number];
  size: number;
  seed: string;
  opacity?: number;
}> = ({ position, size, seed, opacity = 0.34 }) => {
  const frame = useCurrentFrame();
  const puffs = useMemo(() => {
    const rnd = seeded(seed);
    return Array.from({ length: 26 }, () => {
      const x = (rnd() - 0.5) * 2;
      return { x, y: (rnd() - 0.35) * 0.42 * (1 - x * x * 0.8), r: 0.45 + rnd() * 0.5 * (1 - Math.abs(x) * 0.5) };
    }).sort((a, b) => b.y - a.y);
  }, [seed]);
  return (
    <group position={[position[0] + frame * 0.012, position[1], position[2]]}>
      {puffs.map(({ x, y, r }, i) => (
        <sprite key={i} position={[x * size, y * size, i * 0.02]} scale={r * size * 1.5}>
          <spriteMaterial
            map={puffTexture}
            color={y > 0.02 ? "#c3d0f5" : "#6b7fc0"}
            opacity={opacity}
            depthWrite={false}
            fog={false}
          />
        </sprite>
      ))}
    </group>
  );
};

export const FinalScene: React.FC = () => {
  const s = useCurrentFrame() - CROSSFADE;
  const k = progress(s);
  const at = route.getPointAt(k);
  const ahead = route.getTangentAt(k);
  return (
    <AbsoluteFill>
      <Stage>
        <Sky />
        <Moon position={[25, 38, -170]} size={34} />
        <Camera from={[0, 3, 16]} to={[ease(s, [-12, 40, 90], [-3, 3, -21]), ease(s, [-12, 40, 90], [10, 16, 3.5]), -50]} fov={42} />
        <Lighting target={[at.x, at.y, at.z]} warm={1.5} moon={3.4} moonFrom={[5, 7, -8]} warmFrom={[-5, 3, 9]} shadowSize={5} />
        {k < 1 ? (
          <group
            position={at}
            rotation={[-Math.asin(ahead.y) * 0.8, Math.atan2(ahead.x, ahead.z), 0.08 * Math.sin(s * 0.1), "YXZ"]}
          >
            <SleighTeam gallop={1} restless={0}>
              <group position={[0, SEAT_Y, -0.38]}>
                <Santa
                  pose={{
                    ...NEUTRAL,
                    sit: 1,
                    smile: 1,
                    mouth: [0.4, 0.5],
                    head: [0, 0.9, 0],
                    arms: [
                      [-0.85, 0.12, -0.5, -0.15],
                      [-0.1, 2.2, 0, 0.4 + 0.35 * Math.sin(s * 0.35)],
                    ],
                    fingers: 0.8,
                  }}
                />
              </group>
            </SleighTeam>
          </group>
        ) : null}
        <MagicDust path={trail} from={0} to={GONE} count={1500} life={95} spread={0.5} burst={0.006} size={0.75} />
        <Cloud position={[34, 19, -120]} size={23} seed="veil" opacity={0.7} />
        <Cloud position={[-34, 13, -120]} size={20} seed="west" />
        <Cloud position={[4, 1, -100]} size={34} seed="floor" />
        <Cloud position={[-30, 45, -150]} size={15} seed="high" opacity={0.16} />
        <Snowfall box={[30, 20, 30]} center={[0, 8, -4]} count={900} size={0.11} />
      </Stage>
      <Sequence name="Titre" from={48 + CROSSFADE}>
        <ChristmasText />
      </Sequence>
      <AbsoluteFill
        style={{
          backgroundColor: "black",
          opacity: interpolate(s, [SCENES.final - 22, SCENES.final - 3], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        }}
      />
    </AbsoluteFill>
  );
};
