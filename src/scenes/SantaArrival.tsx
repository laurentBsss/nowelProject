import React from "react";
import { useCurrentFrame } from "remotion";
import { PortraitStage } from "../components/PortraitStage";
import { BELLY, NEUTRAL, REST_ARM, Santa, type ArmPose } from "../components/Santa";
import { blink, ease, mix, mouthAt } from "../utils/animations";
import { CROSSFADE, HOHOHO_AT, STARTS } from "../utils/timing";

const WAVE: ArmPose = [-0.1, 1.15, 0, 1.45];

/** Il arrive en sautillant, salue, puis lance son « Ho ! Ho ! Ho ! ». */
export const SantaArrival: React.FC = () => {
  const s = useCurrentFrame() - CROSSFADE;
  const enter = ease(s, [2, 40], [0, 1]);
  const hops = Math.abs(Math.sin(enter * Math.PI * 2)) * 0.13 * (1 - enter * 0.4);
  const wave = ease(s, [34, 50, 128, 146], [0, 1, 1, 0]);
  const swing = Math.sin(s * 0.36) * 0.32 * wave;
  const mouth = mouthAt("hohoho", s + STARTS.arrival - HOHOHO_AT);
  const laugh = ease(s, [54, 62, 112, 124], [0, 1, 1, 0]);
  const shake = Math.sin(s * 0.75) * 0.012 * laugh;
  const lids = blink(s, [44, 131]) + 0.06 * laugh;
  const [x, z, ex, ez] = mix(REST_ARM, WAVE, wave);
  return (
    <PortraitStage>
      <group position={[-2.7 * (1 - enter), hops + Math.abs(shake), 0]} rotation={[0, 0.7 * (1 - enter), 0]}>
        <Santa
          pose={{
            ...NEUTRAL,
            mouth,
            smile: 0.9,
            brow: 0.35 * wave + 0.6 * mouth[0],
            lids: [lids, lids],
            head: [-0.07 * mouth[0] + shake, 0, 0.05 * Math.sin(s * 0.09) - 0.05 * wave],
            lean: 0.05 * Math.sin(enter * Math.PI * 4) * (1 - enter) + 0.02 * wave,
            arms: [[x, z, ex, ez + swing], mix(REST_ARM, BELLY, laugh)],
            fingers: 0.2 + 0.7 * wave,
          }}
        />
      </group>
    </PortraitStage>
  );
};
