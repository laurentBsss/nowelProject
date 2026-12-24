import React from "react";
import { useCurrentFrame } from "remotion";
import { MagicDust } from "../components/MagicDust";
import { PortraitStage } from "../components/PortraitStage";
import { Reindeer } from "../components/Reindeer";
import { BELLY, NEUTRAL, REST_ARM, Santa, type ArmPose } from "../components/Santa";
import message from "../prenoms.json";
import { blink, ease, mix, mouthAt } from "../utils/animations";
import { CROSSFADE, FPS, MESSAGE_AT, SCENES, STARTS } from "../utils/timing";

const OPEN: ArmPose = [-0.55, 0.95, -0.55, 0.55];
const POINT: ArmPose = [-1.0, 0.35, -0.55, -0.1];
const HEART: ArmPose = [-0.7, 0.5, -1.0, -1.25];
const GIFT: ArmPose = [-0.8, 0.5, -0.6, -0.3];
const MAGIC: ArmPose = [-0.35, 1.2, -0.2, 1.25];

const { debut, decalage, fin, prenoms } = message;

/** Un regard et un geste par prénom, une fois à gauche, une fois à droite. */
const STEP = (fin - debut) / prenoms.length;
const CALLS = prenoms.map((_, i) => ({
  from: debut + (i + 0.2) * STEP,
  to: debut + (i + 0.8) * STEP,
  side: i % 2 ? 1 : -1,
}));
const LOOK_AT = [debut - 0.2, ...CALLS.flatMap(({ from, to }) => [from, to]), fin + 0.3];
const LOOK = [0, ...CALLS.flatMap(({ side }) => [side, side]), 0];

type Gesture = readonly [number, ArmPose, ArmPose];

/** Gestes de la suite du message, retardés de « decalage ». */
const AFTER_NAMES: readonly Gesture[] = [
  [3.3, OPEN, OPEN], // je te souhaite
  [3.9, HEART, HEART], // bonheur
  [4.35, HEART, HEART],
  [4.8, GIFT, GIFT], // cadeaux
  [5.35, GIFT, GIFT],
  [6.1, REST_ARM, MAGIC], // magie
  [6.75, REST_ARM, MAGIC],
  [7.2, BELLY, BELLY], // Ho ! Ho ! Ho !
  [9, BELLY, BELLY],
  [9.6, REST_ARM, REST_ARM],
];

/** [seconde dans la voix, bras gauche, bras droit] : gestes calés sur les mots. */
const GESTURES: readonly Gesture[] = [
  [-0.3, REST_ARM, REST_ARM],
  [0.3, OPEN, OPEN], // Joyeux Noël
  [0.95, OPEN, OPEN],
  ...CALLS.flatMap(({ from, to, side }) => {
    const [left, right] = side < 0 ? [POINT, REST_ARM] : [REST_ARM, POINT];
    return [[from, left, right], [to, left, right]] as const;
  }),
  ...AFTER_NAMES.map(([at, left, right]) => [at + decalage, left, right] as const),
];

const armsAt = (t: number): readonly [ArmPose, ArmPose] => {
  const next = GESTURES.findIndex(([at]) => at > t);
  if (next <= 0) return [REST_ARM, REST_ARM];
  const [a, la, ra] = GESTURES[next - 1];
  const [b, lb, rb] = GESTURES[next];
  const k = ease(t, [a, b], [0, 1]);
  return [mix(la, lb, k), mix(ra, rb, k)];
};

const hand = () => [0.74, 1.42, 0.3] as const;
/** Image locale où la voix commence, puis où elle dit « magie ». */
const VOICE = CROSSFADE + MESSAGE_AT - STARTS.arrival;
const MAGIC_AT = VOICE + Math.round((6.2 + decalage) * FPS);

export const ChristmasMessage: React.FC = () => {
  const frame = useCurrentFrame();
  const voiceFrame = frame - VOICE;
  const spoken = voiceFrame / FPS;
  const t = spoken - decalage; // temps de la suite du message
  // Part de la pose finale de la scène 2, pour un raccord invisible.
  const settle = ease(frame - CROSSFADE - SCENES.arrival, [0, 20], [0, 1]);
  const mouth = mouthAt("message", voiceFrame);
  const laugh = ease(t, [6.85, 7.1, 8.7, 9.1], [0, 1, 1, 0]);
  const wink = ease(t, [6.35, 6.5, 6.75, 6.9], [0, 1, 1, 0]);
  const shake = Math.sin(voiceFrame * 0.75) * 0.014 * laugh;
  // Un regard vers chaque enfant, puis retour au spectateur.
  const toward = ease(spoken, LOOK_AT, LOOK);
  const lids = blink(frame - CROSSFADE - SCENES.arrival, [84, 128, 172, 290]) + 0.06 * laugh;
  // Le renne au nez rouge s'invite dans le cadre.
  const peek = ease(t, [7.1, 7.9], [0, 1]);
  return (
    <PortraitStage>
      <group position={[0, Math.abs(shake), 0]}>
        <Santa
          pose={{
            ...NEUTRAL,
            mouth,
            smile: 0.9 - 0.15 * settle + 0.25 * laugh,
            brow: 0.25 * settle + 0.6 * mouth[0] * (0.6 + 0.4 * Math.sin(voiceFrame * 0.07)),
            lids: [lids, Math.max(lids, wink)],
            gaze: [toward * 0.12, 0],
            head: [
              0.03 * Math.sin(voiceFrame * 0.21) * settle - 0.06 * laugh + shake,
              0.13 * toward + 0.04 * Math.sin(voiceFrame * 0.05) * settle,
              0.035 * Math.sin(voiceFrame * 0.11) * settle +
                0.05 * Math.sin(SCENES.arrival * 0.09) * (1 - settle) - 0.07 * toward - 0.09 * wink,
            ],
            lean: 0.02 * Math.sin(voiceFrame * 0.06) * settle + 0.02 * toward,
            arms: armsAt(spoken),
            fingers: 0.2 + 0.25 * settle,
          }}
        />
      </group>
      <group position={[2.9 - 1.95 * peek, -0.05, -0.75]} rotation={[0, -0.5 + 0.25 * peek, 0.06 * (1 - peek)]}>
        <Reindeer leader look={[0.05, 0.1, -0.22 * peek + 0.05 * Math.sin(frame * 0.15)]} />
      </group>
      <MagicDust path={hand} from={MAGIC_AT} to={MAGIC_AT + 26} count={420} life={60} spread={0.06} burst={0.014} size={0.085} />
    </PortraitStage>
  );
};
