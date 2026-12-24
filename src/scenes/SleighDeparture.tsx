import React from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { Camera } from "../components/Camera";
import { Lighting } from "../components/Lighting";
import { MagicDust } from "../components/MagicDust";
import { NEUTRAL, REST_ARM, Santa, type ArmPose } from "../components/Santa";
import { Moon, Sky } from "../components/Sky";
import { SEAT_Y } from "../components/Sleigh";
import { SleighTeam } from "../components/SleighTeam";
import { Snowfall } from "../components/Snowfall";
import { Stage } from "../components/Stage";
import { Village } from "../components/Village";
import { ease, mix } from "../utils/animations";
import { CROSSFADE, SCENES, STARTS, TAKEOFF_AT } from "../utils/timing";

const HEADING = 0.6;
const LIFT = TAKEOFF_AT - STARTS.departure;
const REINS: ArmPose = [-0.85, 0.12, -0.5, -0.15];

/** Position de l'attelage : il glisse, puis s'élève au-dessus de la rue. */
const flight = (s: number) => {
  const k = interpolate(s, [LIFT, SCENES.departure + 10], [0, 1], {
    extrapolateLeft: "clamp",
    easing: Easing.in(Easing.quad),
  });
  const climb = Math.max(0, k - 0.06);
  return {
    x: -1.6 + Math.sin(HEADING) * 8.5 * k,
    y: 6.5 * climb,
    z: 0.6 + Math.cos(HEADING) * 8.5 * k,
    pitch: -0.34 * Math.min(1, climb * 5),
  };
};
const trail = (frame: number) => {
  const p = flight(frame - CROSSFADE);
  return [p.x, p.y + 0.15, p.z] as const;
};

export const SleighDeparture: React.FC = () => {
  const s = useCurrentFrame() - CROSSFADE;
  const { x, y, z, pitch } = flight(s);
  const jump = ease(s, [24, 48], [0, 1]);
  const settle = s > 48 ? Math.exp(-(s - 48) * 0.16) * Math.sin((s - 48) * 0.55) : 0;
  const turn = ease(s, [0, 20, 30, 50], [-0.85, 1.35, 1.35, 0]);
  const cheer = ease(s, [54, 66], [0, 1]);
  const run = ease(s, [LIFT - 6, LIFT + 22], [0, 1]);
  const steps = ease(s, [0, 6, 18, 24], [0, 1, 1, 0]) * Math.abs(Math.sin(s * 0.5)) * 0.05;
  return (
    <Stage>
      <fog attach="fog" args={["#33478a", 22, 120]} />
      <Sky />
      <Moon position={[34, 40, -120]} size={13} />
      <Camera
        from={[-3.6 - 0.5 * ease(s, [0, 150], [0, 1]), 1.75, 9.6]}
        to={[interpolate(s, [0, LIFT - 6, 150], [-0.6, -0.1, 1.5], { easing: Easing.inOut(Easing.sin), extrapolateLeft: "clamp" }), interpolate(s, [0, LIFT - 6, 150], [1.15, 1.35, 3.7], { easing: Easing.inOut(Easing.sin), extrapolateLeft: "clamp" }), 2]}
        fov={ease(s, [0, 150], [36, 47])}
      />
      <Lighting target={[0, 0, 3]} warm={2} moon={2.4} moonFrom={[6, 14, -10]} warmFrom={[-7, 9, 12]} shadowSize={9} />
      <Village />
      <group position={[x, y - 0.03 * settle, z]} rotation={[pitch, HEADING, 0, "YXZ"]}>
        <SleighTeam gallop={run} restless={ease(s, [0, 30, LIFT, LIFT + 16], [0.5, 1, 1, 0])}>
          <group
            position={[-1.45 * (1 - jump), SEAT_Y * jump + Math.sin(Math.PI * jump) + steps, -0.3 - 0.08 * jump]}
            rotation={[0, turn, 0]}
          >
            <Santa
              pose={{
                ...NEUTRAL,
                mouth: [(0.3 + 0.3 * Math.sin(s * 0.45)) * cheer, 0.5],
                smile: 1,
                brow: 0.4 * cheer,
                sit: ease(s, [30, 47], [0, 1]),
                lean: -0.05 * settle,
                head: [-0.1 * cheer, -0.45 * cheer, 0.05 * Math.sin(s * 0.2)],
                arms: [
                  mix(REST_ARM, [-0.3, 2.3, -0.1, 0.4 + 0.25 * Math.sin(s * 0.35)], cheer),
                  mix(REST_ARM, REINS, jump),
                ],
                fingers: 0.2 + 0.6 * cheer,
              }}
            />
          </group>
        </SleighTeam>
      </group>
      {/* nuage de neige magique, puis traînée dorée */}
      <MagicDust path={trail} from={LIFT + CROSSFADE - 4} to={LIFT + CROSSFADE + 40} count={900} life={70} spread={0.7} burst={0.03} size={0.34} color="#dfeaff" />
      <MagicDust path={trail} from={LIFT + CROSSFADE} to={SCENES.departure + CROSSFADE} count={900} life={60} spread={0.45} burst={0.008} size={0.15} />
      <Snowfall box={[20, 10, 20]} center={[0, 4, 2]} count={1300} size={0.09} />
    </Stage>
  );
};
