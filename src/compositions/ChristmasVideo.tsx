import React from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { AudioManager } from "../audio/AudioManager";
import { ChristmasMessage } from "../scenes/ChristmasMessage";
import { FinalScene } from "../scenes/FinalScene";
import { Introduction } from "../scenes/Introduction";
import { SantaArrival } from "../scenes/SantaArrival";
import { SleighDeparture } from "../scenes/SleighDeparture";
import { CROSSFADE, SCENES, STARTS } from "../utils/timing";

const FadeIn: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      opacity: interpolate(useCurrentFrame(), [0, CROSSFADE], [0, 1], {
        extrapolateRight: "clamp",
      }),
    }}
  >
    {children}
  </AbsoluteFill>
);

// premountFor={0} : monter deux décors 3D à l'avance sature la mémoire.
export const ChristmasVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "black" }}>
    <Sequence name="1. Village" durationInFrames={SCENES.introduction} premountFor={0}>
      <FadeIn>
        <Introduction />
      </FadeIn>
    </Sequence>
    <Sequence name="2. Arrivée" from={STARTS.arrival - CROSSFADE} durationInFrames={SCENES.arrival + CROSSFADE} premountFor={0}>
      <FadeIn>
        <SantaArrival />
      </FadeIn>
    </Sequence>
    {/* trimBefore : la scène 3 reprend l'horloge de la scène 2, sans saut. */}
    <Sequence
      name="3. Message"
      from={STARTS.message}
      trimBefore={CROSSFADE + SCENES.arrival}
      durationInFrames={SCENES.message}
      premountFor={0}
    >
      <ChristmasMessage />
    </Sequence>
    <Sequence name="4. Départ" from={STARTS.departure - CROSSFADE} durationInFrames={SCENES.departure + CROSSFADE} premountFor={0}>
      <FadeIn>
        <SleighDeparture />
      </FadeIn>
    </Sequence>
    <Sequence name="5. Ciel" from={STARTS.final - CROSSFADE} durationInFrames={SCENES.final + CROSSFADE} premountFor={0}>
      <FadeIn>
        <FinalScene />
      </FadeIn>
    </Sequence>
    <AbsoluteFill
      style={{
        background: "radial-gradient(ellipse at center, transparent 58%, rgba(3,6,24,.5) 100%)",
      }}
    />
    <AudioManager />
  </AbsoluteFill>
);
