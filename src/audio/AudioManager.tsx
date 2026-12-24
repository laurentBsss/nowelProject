import { Audio } from "@remotion/media";
import React from "react";
import { interpolate, staticFile, useCurrentFrame } from "remotion";
import message from "../prenoms.json";
import { FPS, HOHOHO_AT, MESSAGE_AT, STARTS, TAKEOFF_AT, TOTAL_FRAMES } from "../utils/timing";

/** Musique : baissée sous la voix, remontée au départ, fondue à la fin. */
const Music: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <Audio
      name="Musique"
      src={staticFile("audio/musique.wav")}
      volume={interpolate(
        frame,
        [0, 8, HOHOHO_AT - 14, HOHOHO_AT, HOHOHO_AT + 54, HOHOHO_AT + 72, MESSAGE_AT - 12, MESSAGE_AT, STARTS.departure - 26 + message.decalage * FPS, STARTS.departure + 30 + message.decalage * FPS, TOTAL_FRAMES - 40, TOTAL_FRAMES - 2],
        [0.35, 0.8, 0.8, 0.3, 0.3, 0.6, 0.6, 0.3, 0.3, 0.9, 0.9, 0],
        { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
      )}
    />
  );
};

export const AudioManager: React.FC = () => (
  <>
    <Music />
    <Audio name="Voix : Ho ho ho" from={HOHOHO_AT} src={staticFile("audio/voix-hohoho.wav")} />
    <Audio name="Voix : message" from={MESSAGE_AT} src={staticFile("audio/voix-message.wav")} />
    <Audio name="Décollage" from={TAKEOFF_AT - 14} src={staticFile("audio/decollage.wav")} volume={0.5} />
  </>
);
