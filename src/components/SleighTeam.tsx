import React from "react";
import * as THREE from "three";
import { loft, v } from "../utils/geometry";
import { Reindeer } from "./Reindeer";
import { Sleigh } from "./Sleigh";

const leather = new THREE.MeshStandardMaterial({ color: "#5a2417", roughness: 0.6 });
const ROWS = [2.95, 4.75];
const reins = [-0.77, 0.77].map((x) =>
  loft(
    [v(x * 0.3, 1.15, 0.2), v(x * 0.7, 1.12, 1.6), v(x, 1.12, 3.2), v(x, 1.14, 5.1)],
    () => 0.013,
    40,
    6,
  ),
);

/** Traîneau et quatre rennes, tournés vers +z ; le passager est placé par la scène. */
export const SleighTeam: React.FC<{
  gallop: number;
  restless: number;
  children?: React.ReactNode;
}> = ({ gallop, restless, children }) => (
  <group>
    <Sleigh />
    {children}
    {reins.map((g, i) => (
      <mesh key={i} geometry={g} material={leather} />
    ))}
    {ROWS.map((z, row) =>
      [-0.5, 0.5].map((x, i) => (
        <group key={`${row}${i}`} position={[x, 0, z]}>
          <Reindeer gallop={gallop} restless={restless} phase={row * 1.3 + i * 2.1} leader={row === 1 && i === 0} />
        </group>
      )),
    )}
  </group>
);
