import React from "react";
import * as THREE from "three";
import { furGeometry, furMaterial, loft, v } from "../utils/geometry";

const lacquer = new THREE.MeshPhysicalMaterial({
  color: "#a80c14",
  roughness: 0.3,
  clearcoat: 1,
  clearcoatRoughness: 0.12,
  side: THREE.DoubleSide,
});
const gold = new THREE.MeshStandardMaterial({ color: "#eebb50", roughness: 0.25, metalness: 0.85 });
const seat = new THREE.MeshStandardMaterial({ color: "#5c1016", roughness: 0.9 });
const sack = new THREE.MeshStandardMaterial({ color: "#7a4a2a", roughness: 0.95 });
const white = furMaterial("#fbf7f0");
const ball = new THREE.SphereGeometry(1, 32, 24);

const HALF = 0.62;
/** Profil d'un flanc, dans le plan (z, y) : avant relevé en volute, dossier haut. */
const outline: [number, number][] = [
  [1.32, 1.3],
  [1.42, 1.05],
  [1.28, 0.72],
  [0.9, 0.42],
  [0.2, 0.34],
  [-0.6, 0.36],
  [-1.02, 0.6],
  [-1.2, 1.1],
  [-1.3, 1.62],
];
const rim: [number, number][] = [
  [-1.3, 1.62],
  [-0.98, 1.46],
  [-0.62, 1.1],
  [0.1, 0.92],
  [0.75, 0.98],
  [1.1, 1.2],
  [1.32, 1.3],
];
const curve = (points: [number, number][], x: number) =>
  new THREE.CatmullRomCurve3(points.map(([z, y]) => v(x, y, z)));

const side = (() => {
  const s = new THREE.Shape();
  const all = [...curve(outline, 0).getPoints(50), ...curve(rim, 0).getPoints(40)];
  all.forEach((p, i) => s[i ? "lineTo" : "moveTo"](p.z, p.y));
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 });
})();
/** Coque : le profil balayé d'un flanc à l'autre. */
const hull = (() => {
  const points = curve(outline, 0).getPoints(50);
  const g = new THREE.PlaneGeometry(1, 1, 1, 50);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const q = points[Math.floor(i / 2)];
    p.setXYZ(i, p.getX(i) * 2 * HALF, q.y, q.z);
  }
  g.computeVertexNormals();
  return g;
})();
const tube = (points: [number, number][], x: number, r: number) => loft(curve(points, x).getPoints(14), () => r, 60, 10);
const runner: [number, number][] = [
  [-1.35, 0.1],
  [-0.6, 0.05],
  [0.8, 0.05],
  [1.5, 0.14],
  [1.88, 0.46],
  [1.8, 0.84],
  [1.55, 0.82],
  [1.58, 0.62],
];
const scroll: [number, number][] = [
  [-0.7, 0.62],
  [-0.2, 0.52],
  [0.4, 0.56],
  [0.85, 0.74],
  [0.92, 0.92],
  [0.74, 0.92],
  [0.74, 0.8],
];
const trims = [-1, 1].flatMap((s) => [
  tube(rim, s * (HALF + 0.02), 0.035),
  tube(outline, s * (HALF + 0.02), 0.022),
  tube(runner, s * 0.52, 0.036),
  tube(scroll, s * (HALF + 0.07), 0.018),
]);
const backFur = furGeometry(
  loft([v(-HALF, 1.62, -1.3), v(0, 1.66, -1.31), v(HALF, 1.62, -1.3)], () => 0.05, 16, 12),
  "seatback",
  2600,
  0.05,
  0.004,
  0,
);

const Gift: React.FC<{
  position: [number, number, number];
  size: [number, number, number];
  color: string;
  bow: string;
  turn: number;
}> = ({ position, size: [w, h, d], color, bow, turn }) => (
  <group position={position} rotation={[0.08, turn, 0.1 * Math.sin(turn * 9)]}>
    <mesh castShadow>
      <boxGeometry args={[w, h, d]} />
      <meshStandardMaterial color={color} roughness={0.45} />
    </mesh>
    <mesh>
      <boxGeometry args={[w * 1.02, h * 1.02, d * 0.18]} />
      <meshStandardMaterial color={bow} roughness={0.35} />
    </mesh>
    <mesh>
      <boxGeometry args={[w * 0.18, h * 1.02, d * 1.02]} />
      <meshStandardMaterial color={bow} roughness={0.35} />
    </mesh>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * w * 0.13, h * 0.6, 0]} rotation={[0, 0, s * 0.7]} scale={[1, 0.6, 0.6]}>
        <torusGeometry args={[w * 0.13, w * 0.045, 8, 18]} />
        <meshStandardMaterial color={bow} roughness={0.35} />
      </mesh>
    ))}
  </group>
);

/** Traîneau tourné vers +z ; hauteur d'assise du Père Noël. */
export const SEAT_Y = 0.32;

export const Sleigh: React.FC = () => (
  <group>
    {[-HALF - 0.05, HALF].map((x) => (
      <mesh key={x} geometry={side} material={lacquer} position={[x + 0.05, 0, 0]} rotation={[0, -Math.PI / 2, 0]} castShadow receiveShadow />
    ))}
    <mesh geometry={hull} material={lacquer} castShadow receiveShadow />
    {trims.map((g, i) => (
      <mesh key={i} geometry={g} material={gold} castShadow />
    ))}
    {[-0.75, 0, 0.75].flatMap((z) =>
      [-0.52, 0.52].map((x) => (
        <mesh key={`${z}${x}`} material={gold} position={[x, 0.23, z]}>
          <cylinderGeometry args={[0.024, 0.024, 0.36, 8]} />
        </mesh>
      )),
    )}
    <mesh material={seat} position={[0, 0.62, -0.42]}>
      <boxGeometry args={[HALF * 1.95, 0.24, 0.6]} />
    </mesh>
    <mesh geometry={backFur} material={white} />
    <mesh geometry={ball} material={sack} position={[0.05, 1.3, -0.84]} scale={[0.5, 0.6, 0.27]} castShadow />
    <Gift position={[-0.32, 1.86, -0.98]} size={[0.36, 0.34, 0.34]} color="#1d6b4a" bow="#f2c14e" turn={0.4} />
    <Gift position={[0.2, 1.98, -1.0]} size={[0.42, 0.3, 0.36]} color="#2a5fb0" bow="#f4f4f4" turn={-0.3} />
    <Gift position={[0.5, 1.66, -0.95]} size={[0.28, 0.36, 0.28]} color="#e9b949" bow="#b3141b" turn={0.9} />
    <Gift position={[-0.05, 2.28, -0.98]} size={[0.26, 0.24, 0.26]} color="#b3141b" bow="#f2c14e" turn={0.2} />
  </group>
);
