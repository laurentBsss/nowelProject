import { loadFont } from "@remotion/fonts";
import React from "react";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import message from "../prenoms.json";
import { seeded } from "../utils/geometry";

/** « A, B & C » */
const NAMES = message.prenoms.join(", ").replace(/, ([^,]*)$/, " & $1").toLocaleUpperCase("fr");

loadFont({
  family: "Mountains of Christmas",
  url: staticFile("fonts/MountainsofChristmas-Bold.ttf"),
  weight: "700",
});

const twinkles = (() => {
  const rnd = seeded("title");
  return Array.from({ length: 34 }, () => ({
    x: 14 + rnd() * 72,
    y: 24 + rnd() * 50,
    size: 14 + rnd() * 34,
    phase: rnd() * 90,
  }));
})();

const Line: React.FC<{ text: string; size: number; delay: number }> = ({ text, size, delay }) => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", justifyContent: "center", fontSize: size, lineHeight: 1.16, whiteSpace: "pre" }}>
      {[...text].map((letter, i) => {
        const t = interpolate(frame - delay - i * 0.8, [0, 18], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: Easing.out(Easing.cubic),
        });
        // Un reflet parcourt le titre, lettre après lettre.
        const shine = Math.exp(-(((frame - 40 - i * 1.6) / 4) ** 2));
        return (
          <span
            key={i}
            style={{
              opacity: t,
              translate: `0 ${(1 - t) * 34}px`,
              scale: 0.7 + 0.3 * t,
              padding: "0 0.02em",
              backgroundImage: `linear-gradient(rgba(255,255,255,${shine}), rgba(255,255,255,${shine})), linear-gradient(180deg, #fffbe6 12%, #ffdf86 48%, #f0a92e 88%)`,
              backgroundClip: "text",
              WebkitBackgroundClip: "text",
              color: "transparent",
            }}
          >
            {letter}
          </span>
        );
      })}
    </div>
  );
};

export const ChristmasText: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = 0.75 + 0.25 * Math.sin(frame * 0.16);
  return (
    <AbsoluteFill style={{ justifyContent: "center", fontFamily: "Mountains of Christmas", fontWeight: 700 }}>
      <div
        style={{
          filter: `drop-shadow(0 3px 2px rgba(60,20,0,.55)) drop-shadow(0 0 ${26 * glow}px rgba(255,190,80,.75))`,
          scale: interpolate(frame, [0, 90], [0.97, 1.03]),
        }}
      >
        <Line text="JOYEUX NOËL" size={168} delay={0} />
        <Line text={NAMES} size={Math.min(196, (196 * 15) / NAMES.length)} delay={5} />
      </div>
      {twinkles.map(({ x, y, size, phase }, i) => (
        <svg
          key={i}
          viewBox="-1 -1 2 2"
          style={{
            position: "absolute",
            left: `${x}%`,
            top: `${y}%`,
            width: size,
            height: size,
            opacity:
              interpolate(frame, [8, 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) *
              Math.max(0, Math.sin((frame + phase) * 0.17)) ** 3,
            rotate: `${frame + phase}deg`,
          }}
        >
          <path d="M0-1Q.08-.08 1 0Q.08.08 0 1Q-.08.08-1 0Q-.08-.08 0-1Z" fill="#fff4cf" />
        </svg>
      ))}
    </AbsoluteFill>
  );
};
