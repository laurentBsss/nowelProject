import React from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { furGeometry, furMaterial, loft, v } from "../utils/geometry";
import { Glow } from "./Glow";

const coat = new THREE.MeshStandardMaterial({ color: "#8a5a34", roughness: 0.85 });
const pale = new THREE.MeshStandardMaterial({ color: "#d9bd98", roughness: 0.9 });
const chestFur = furMaterial("#f0dfc4");
const antlerMaterial = new THREE.MeshStandardMaterial({ color: "#6b4a2c", roughness: 0.7 });
const hoof = new THREE.MeshStandardMaterial({ color: "#2a1c14", roughness: 0.5 });
const strap = new THREE.MeshStandardMaterial({ color: "#b3141b", roughness: 0.5 });
const gold = new THREE.MeshStandardMaterial({ color: "#f0bb4c", roughness: 0.25, metalness: 0.8 });
const eyeWhite = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.2 });
const black = new THREE.MeshStandardMaterial({ color: "#120b08", roughness: 0.15 });
const shine = new THREE.MeshBasicMaterial({ color: "#ffffff" });
const redNose = new THREE.MeshStandardMaterial({
  color: "#ff2418",
  roughness: 0.2,
  emissive: "#ff1a10",
  emissiveIntensity: 0.9,
});
const ball = new THREE.SphereGeometry(1, 32, 24);

const body = loft(
  [v(0, 1.04, -0.62), v(0, 1.06, -0.3), v(0, 1.02, 0.1), v(0, 1.08, 0.45), v(0, 1.16, 0.62)],
  (t) => 0.27 * Math.sin(Math.PI * (0.13 + 0.74 * t)) ** 0.5 + 0.02,
  30,
  26,
);
const neck = loft([v(0, 1.08, 0.42), v(0, 1.35, 0.62), v(0, 1.68, 0.74)], (t) => 0.21 - 0.07 * t, 16, 22);
const ruff = furGeometry(
  new THREE.SphereGeometry(0.2, 20, 14),
  "ruff",
  3000,
  0.085,
  0.006,
  0.7,
);
const tail = furGeometry(new THREE.SphereGeometry(0.07, 12, 8), "tail", 300, 0.1, 0.008, 0);

const antler = (() => {
  const branch = (points: THREE.Vector3[], r: number) => loft(points, (t) => r * (1 - 0.7 * t), 14, 8);
  return [
    branch([v(0.07, 0.16, 0), v(0.2, 0.36, -0.06), v(0.3, 0.6, -0.02), v(0.26, 0.82, 0.08)], 0.034),
    branch([v(0.18, 0.33, -0.05), v(0.22, 0.45, 0.1), v(0.2, 0.56, 0.2)], 0.024),
    branch([v(0.28, 0.54, -0.03), v(0.41, 0.66, 0), v(0.46, 0.8, 0.05)], 0.022),
  ];
})();

const Leg: React.FC<{ x: number; z: number; swing: number; bend: number }> = ({ x, z, swing, bend }) => (
  <group position={[x, 0.95, z]} rotation={[swing, 0, 0]}>
    <mesh material={coat} position={[0, -0.2, 0]} castShadow>
      <cylinderGeometry args={[0.095, 0.055, 0.46, 14]} />
    </mesh>
    <group position={[0, -0.43, 0]} rotation={[bend, 0, 0]}>
      <mesh geometry={ball} material={coat} scale={0.057} />
      <mesh material={coat} position={[0, -0.2, 0]} castShadow>
        <cylinderGeometry args={[0.052, 0.042, 0.4, 14]} />
      </mesh>
      <mesh material={hoof} position={[0, -0.44, 0.015]} castShadow>
        <cylinderGeometry args={[0.052, 0.07, 0.11, 14]} />
      </mesh>
    </group>
  </group>
);

/**
 * Un renne tourné vers +z.
 * gallop : 0 = immobile, 1 = plein galop ; restless : piaffe et remue la tête.
 */
export const Reindeer: React.FC<{
  gallop?: number;
  restless?: number;
  phase?: number;
  leader?: boolean;
  look?: readonly [number, number, number];
}> = ({ gallop = 0, restless = 0, phase = 0, leader = false, look = [0, 0, 0] }) => {
  const frame = useCurrentFrame();
  const g = frame * 0.42 + phase;
  const r = frame * 0.24 + phase * 2;
  const paw = Math.max(0, Math.sin(r)) * restless;
  const leg = (offset: number) => gallop * 0.75 * Math.sin(g + offset);
  const knee = (offset: number, sign: number) =>
    gallop * sign * (0.35 + 0.5 * Math.max(0, Math.cos(g + offset)));
  const blinking = Math.sin(frame * 0.07 + phase * 3) > 0.985 ? 0.15 : 1;
  return (
    <group
      position={[0, gallop * 0.05 * Math.sin(g) + restless * 0.025 * Math.abs(Math.sin(r)), 0]}
      rotation={[gallop * 0.06 * Math.cos(g), 0, 0]}
    >
      <mesh geometry={body} material={coat} castShadow receiveShadow />
      <mesh geometry={ball} material={coat} position={[0, 1.05, -0.56]} scale={[0.23, 0.24, 0.17]} castShadow />
      <mesh geometry={ball} material={coat} position={[0, 1.1, 0.52]} scale={[0.22, 0.24, 0.2]} castShadow />
      <mesh geometry={ball} material={pale} position={[0, 0.94, -0.02]} scale={[0.2, 0.17, 0.46]} />
      <mesh geometry={tail} material={chestFur} position={[0, 1.2, -0.74]} />
      <mesh geometry={neck} material={coat} castShadow />
      <mesh geometry={ruff} material={chestFur} position={[0, 1.24, 0.62]} scale={[0.95, 1.25, 0.85]} />
      {/* harnais */}
      <mesh material={strap} position={[0, 1.03, 0.16]} scale={[1, 1.05, 1]}>
        <torusGeometry args={[0.268, 0.024, 8, 40]} />
      </mesh>
      <mesh material={strap} position={[0, 1.38, 0.64]} rotation={[1.15, 0, 0]}>
        <torusGeometry args={[0.2, 0.03, 8, 36]} />
      </mesh>
      {[-0.6, 0, 0.6].map((a) => (
        <mesh key={a} geometry={ball} material={gold} position={[Math.sin(a) * 0.24, 1.27 + Math.abs(a) * 0.06, 0.66 + Math.cos(a) * 0.2]} scale={0.045} />
      ))}
      <Leg x={-0.13} z={0.42} swing={leg(0) - paw * 0.75} bend={knee(0, 1) + paw * 1.1} />
      <Leg x={0.13} z={0.42} swing={leg(0.6)} bend={knee(0.6, 1)} />
      <Leg x={-0.13} z={-0.5} swing={leg(2.8)} bend={knee(2.8, 1)} />
      <Leg x={0.13} z={-0.5} swing={leg(3.4)} bend={knee(3.4, 1)} />
      <group
        position={[0, 1.74, 0.76]}
        rotation={[
          look[0] + restless * 0.14 * Math.sin(r * 0.8) + gallop * 0.1 * Math.sin(g + 1),
          look[1] + restless * 0.22 * Math.sin(r * 0.45),
          look[2],
        ]}
      >
        <mesh geometry={ball} material={coat} scale={[0.175, 0.185, 0.21]} castShadow />
        <mesh geometry={ball} material={coat} position={[0, -0.06, 0.18]} scale={[0.12, 0.115, 0.2]} castShadow />
        <mesh geometry={ball} material={pale} position={[0, -0.09, 0.29]} scale={[0.115, 0.095, 0.13]} />
        <mesh geometry={ball} material={leader ? redNose : black} position={[0, -0.03, 0.42]} scale={leader ? 0.068 : [0.05, 0.04, 0.035]} />
        {leader ? <Glow position={[0, -0.03, 0.47]} size={0.75} color="#ff3020" opacity={0.75} /> : null}
        {[-1, 1].map((s) => (
          <group key={s} scale={[s, 1, 1]}>
            <group position={[0.105, 0.055, 0.135]} scale={[1, blinking, 1]}>
              <mesh geometry={ball} material={eyeWhite} scale={[0.056, 0.066, 0.05]} />
              <mesh geometry={ball} material={black} position={[0.004, 0, 0.02]} scale={[0.037, 0.048, 0.036]} />
              <mesh geometry={ball} material={shine} position={[0.012, 0.022, 0.053]} scale={0.011} />
            </group>
            <group position={[0.15, 0.1, -0.05]} rotation={[0, 0.3, -1.05 + 0.12 * Math.sin(frame * 0.17 + phase)]}>
              <mesh geometry={ball} material={coat} position={[0, 0.12, 0]} scale={[0.055, 0.15, 0.03]} />
              <mesh geometry={ball} material={pale} position={[0, 0.12, 0.016]} scale={[0.034, 0.11, 0.022]} />
            </group>
            {antler.map((branch, i) => (
              <mesh key={i} geometry={branch} material={antlerMaterial} castShadow />
            ))}
          </group>
        ))}
      </group>
    </group>
  );
};
