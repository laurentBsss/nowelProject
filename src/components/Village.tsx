import React, { useLayoutEffect, useMemo, useRef } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { addLight, glowTexture, lathe, puffTexture, seeded } from "../utils/geometry";
import { Glow } from "./Glow";

const snow = new THREE.MeshStandardMaterial({ color: "#e9f0ff", roughness: 0.9 });
const wood = new THREE.MeshStandardMaterial({ color: "#4a2c1c", roughness: 0.85 });
const stone = new THREE.MeshStandardMaterial({ color: "#77706e", roughness: 0.95 });
const iron = new THREE.MeshStandardMaterial({ color: "#1b1d24", roughness: 0.5, metalness: 0.4 });
const ice = new THREE.MeshStandardMaterial({ color: "#cfe4ff", roughness: 0.15, transparent: true, opacity: 0.8 });
const holly = new THREE.MeshStandardMaterial({ color: "#1f5a33", roughness: 0.9 });
const ribbon = new THREE.MeshStandardMaterial({ color: "#c4161c", roughness: 0.5 });
const lit = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ff9330").multiplyScalar(1.25) });
const box = new THREE.BoxGeometry(1, 1, 1);
const ball = new THREE.SphereGeometry(1, 20, 14);

const BULBS = ["#ff4136", "#ffd24a", "#3ddc68", "#4aa8ff", "#ff7bd1"];
const bulbColors = BULBS.map((c) => new THREE.Color(c));
const bulbGeometry = new THREE.SphereGeometry(1, 8, 6);
const bulbMaterial = new THREE.MeshBasicMaterial({ toneMapped: false });

/** Guirlande : ampoules et halos qui scintillent chacun à leur rythme. */
export const Garland: React.FC<{
  points: THREE.Vector3[];
  size?: number;
  offset?: number;
}> = ({ points, size = 0.045, offset = 0 }) => {
  const frame = useCurrentFrame();
  const mesh = useRef<THREE.InstancedMesh>(null);
  const halo = useMemo(() => {
    const g = new THREE.BufferGeometry().setFromPoints(points);
    g.setAttribute("color", new THREE.Float32BufferAttribute(points.length * 3, 3));
    return g;
  }, [points]);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    points.forEach((p, i) => {
      m.makeScale(size, size * 1.3, size).setPosition(p);
      mesh.current?.setMatrixAt(i, m);
    });
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, [points, size]);
  useLayoutEffect(() => {
    const c = new THREE.Color();
    points.forEach((_, i) => {
      const k = 0.62 + 0.5 * Math.sin(frame * 0.13 + i * 1.9 + offset);
      c.copy(bulbColors[(i + offset) % 5]).multiplyScalar(Math.max(0.2, k) * 1.25);
      mesh.current?.setColorAt(i, c);
      halo.attributes.color.setXYZ(i, c.r, c.g, c.b);
    });
    if (mesh.current?.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    halo.attributes.color.needsUpdate = true;
  }, [frame, points, halo, offset]);
  return (
    <>
      <instancedMesh ref={mesh} args={[bulbGeometry, bulbMaterial, points.length]} />
      <points geometry={halo}>
        <pointsMaterial
          map={glowTexture}
          vertexColors
          size={size * 11}
          transparent
          opacity={0.65}
          depthWrite={false}
          {...addLight}
          fog={false}
        />
      </points>
    </>
  );
};

// -------------------------------------------------------------- sapins
const TREE_LAYERS = 6;
const layerAt = (i: number) => {
  const k = i / TREE_LAYERS;
  return { y: 0.75 + k * 3.1, r: 1.5 * (1 - k) + 0.22, h: 1.25 - 0.45 * k };
};

/** Un sapin : étages de branches dentelés, neige peinte sur le dessus. */
const treeGeometry = (() => {
  const rnd = seeded("tree");
  const parts: THREE.BufferGeometry[] = [];
  const green = new THREE.Color("#123f2c");
  const white = new THREE.Color("#e8f0ff");
  for (let i = 0; i < TREE_LAYERS; i++) {
    const { y, r, h } = layerAt(i);
    const g = new THREE.ConeGeometry(r, h, 40, 5, true);
    const p = g.attributes.position;
    const colors: number[] = [];
    const twist = rnd() * 6;
    for (let j = 0; j < p.count; j++) {
      const t = 0.5 - p.getY(j) / h;
      const a = Math.atan2(p.getZ(j), p.getX(j));
      const tooth = Math.sin(a * 10 + twist);
      const k = 1 + 0.13 * tooth * t;
      p.setXYZ(j, p.getX(j) * k, p.getY(j) + y + h / 2 - 0.2 * t * t * (1 + tooth * 0.6), p.getZ(j) * k);
      const cover = Math.sin(a * 3 + i * 2) * 0.5 + Math.sin(a * 7 - i) * 0.35 + 0.35;
      const c = green.clone().lerp(white, THREE.MathUtils.smoothstep(cover * (0.35 + 0.75 * t), 0.15, 0.55));
      colors.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    parts.push(g);
  }
  const trunk = new THREE.CylinderGeometry(0.16, 0.22, 1, 10);
  trunk.translate(0, 0.45, 0);
  const brown = new THREE.Color("#3a2316");
  trunk.setAttribute(
    "color",
    new THREE.Float32BufferAttribute(
      Array.from({ length: trunk.attributes.position.count }, () => [brown.r, brown.g, brown.b]).flat(),
      3,
    ),
  );
  parts.push(trunk);
  return mergeGeometries(parts);
})();
const treeMaterial = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.9,
  side: THREE.DoubleSide,
});

type Spot = readonly [x: number, z: number, scale: number];

const Forest: React.FC<{ spots: readonly Spot[] }> = ({ spots }) => {
  const mesh = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    spots.forEach(([x, z, s], i) => {
      o.position.set(x, groundHeight(x, z) - 0.1, z);
      o.rotation.y = i * 1.7;
      o.scale.set(s, s * (1 + 0.12 * Math.sin(i * 3)), s);
      o.updateMatrix();
      mesh.current?.setMatrixAt(i, o.matrix);
    });
    if (mesh.current) mesh.current.instanceMatrix.needsUpdate = true;
  }, [spots]);
  return (
    <instancedMesh
      ref={mesh}
      args={[treeGeometry, treeMaterial, spots.length]}
      castShadow
      receiveShadow
      frustumCulled={false}
    />
  );
};

const star = (() => {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.11 : 0.27;
    const a = (i * Math.PI) / 5 + Math.PI / 2;
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelSize: 0.02, bevelThickness: 0.02 });
})();

const treeBulbs = (() => {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < 100; i++) {
    const t = i / 100;
    const a = t * Math.PI * 13;
    const y = 0.85 + t * 3.5;
    const r = 1.62 * (1 - t) + 0.14;
    points.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
  }
  return points;
})();

export const ChristmasTree: React.FC<{ spot: Spot; offset?: number }> = ({
  spot: [x, z, s],
  offset = 0,
}) => (
  <group position={[x, groundHeight(x, z) - 0.1, z]} scale={s}>
    <mesh geometry={treeGeometry} material={treeMaterial} castShadow receiveShadow />
    <Garland points={treeBulbs} size={0.05} offset={offset} />
    <mesh geometry={star} material={lit} position={[0, 4.85, 0]} />
    <Glow position={[0, 4.85, 0.1]} size={1.8} color="#ffcf6a" opacity={0.8} />
  </group>
);

// ------------------------------------------------------------- maisons
const snowSlab = new RoundedBoxGeometry(1, 1, 1, 4, 0.42);
const wreath = new THREE.TorusGeometry(0.19, 0.06, 8, 20);

const Window: React.FC<{
  position: [number, number, number];
  rotation?: number;
  w?: number;
  h?: number;
}> = ({ position, rotation = 0, w = 0.62, h = 0.8 }) => (
  <group position={position} rotation={[0, rotation, 0]}>
    <mesh geometry={box} material={wood} scale={[w + 0.16, h + 0.16, 0.08]} />
    <mesh geometry={box} material={lit} scale={[w, h, 0.1]} />
    <mesh geometry={box} material={wood} scale={[0.045, h, 0.13]} />
    <mesh geometry={box} material={wood} scale={[w, 0.045, 0.13]} />
    <mesh geometry={snowSlab} material={snow} position={[0, -h / 2 - 0.07, 0.09]} scale={[w + 0.24, 0.12, 0.2]} />
    {[-1, 1].map((s) => (
      <mesh key={s} geometry={box} material={ribbon} position={[s * (w / 2 + 0.2), 0, 0.03]} scale={[0.22, h + 0.08, 0.05]} />
    ))}
    <Glow position={[0, 0, 0.25]} size={2.5} color="#ff9a3c" opacity={0.42} />
  </group>
);

const Smoke: React.FC<{ seed: number }> = ({ seed }) => {
  const frame = useCurrentFrame();
  return (
    <>
      {Array.from({ length: 7 }, (_, i) => {
        const t = ((frame / 130 + i / 7 + seed * 0.13) % 1 + 1) % 1;
        return (
          <sprite
            key={i}
            position={[0.5 * t * t + 0.1 * Math.sin(t * 9 + i), t * 2.6, 0]}
            scale={0.5 + t * 1.6}
          >
            <spriteMaterial
              map={puffTexture}
              color="#aab6d8"
              opacity={0.2 * Math.sin(Math.PI * t)}
              depthWrite={false}
            />
          </sprite>
        );
      })}
    </>
  );
};

type HouseProps = {
  position: [number, number];
  rotation?: number;
  size?: [number, number, number];
  color: string;
  seed: number;
};

/** Maison à colombages ; le pignon et la porte regardent vers +z. */
const House: React.FC<HouseProps> = ({
  position: [x, z],
  rotation = 0,
  size: [w, h, d] = [3.6, 2.4, 3.6],
  color,
  seed,
}) => {
  const rise = w * 0.62;
  const slope = Math.atan2(rise, w / 2);
  const slant = Math.hypot(rise, w / 2) + 0.55;
  const { gable, wall, bulbs, icicles, roofSnow } = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, rise);
    const edge: THREE.Vector3[] = [];
    const n = 13;
    for (let i = 0; i <= n * 2; i++) {
      const k = i / n - 1;
      const sag = 0.05 * Math.abs(Math.sin(i * 1.2));
      edge.push(
        new THREE.Vector3(k * (w / 2 + 0.3), h + rise + 0.05 - Math.abs(k) * (rise + 0.38) - sag, d / 2 + 0.42),
      );
    }
    const rnd = seeded(`ice${seed}`);
    return {
      gable: new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }),
      wall: new THREE.MeshStandardMaterial({ color, roughness: 0.9 }),
      bulbs: edge,
      roofSnow: new RoundedBoxGeometry(slant + 0.1, 0.32, d + 0.95, 5, 0.15),
      icicles: Array.from({ length: 12 }, (_, i) => ({
        z: (i / 11 - 0.5) * (d + 0.5),
        l: 0.12 + rnd() * 0.32,
      })),
    };
  }, [w, h, d, rise, slant, color, seed]);
  return (
    <group position={[x, groundHeight(x, z) - 0.05, z]} rotation={[0, rotation, 0]}>
      <mesh geometry={box} material={wall} position={[0, h / 2, 0]} scale={[w, h, d]} castShadow receiveShadow />
      <mesh geometry={gable} material={wall} position={[0, h, -d / 2]} castShadow receiveShadow />
      <mesh geometry={box} material={stone} position={[0, 0.16, 0]} scale={[w + 0.14, 0.34, d + 0.14]} receiveShadow />
      {/* colombages */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={box} material={wood} position={[s * (w / 2 - 0.05), h / 2, d / 2 + 0.01]} scale={[0.17, h, 0.1]} />
          <mesh geometry={box} material={wood} position={[s * w * 0.17, h + rise * 0.24, d / 2 + 0.01]} rotation={[0, 0, s * 0.5]} scale={[0.11, rise * 0.55, 0.08]} />
          {/* toit et manteau de neige */}
          <group position={[(s * w) / 4 + s * 0.1, h + rise / 2 - 0.06, 0.05]} rotation={[0, 0, -s * slope]}>
            <mesh geometry={box} material={wood} position={[0, 0.04, 0]} scale={[slant, 0.12, d + 0.8]} castShadow />
            <mesh geometry={roofSnow} material={snow} position={[s * -0.02, 0.2, 0]} castShadow receiveShadow />
          </group>
          {icicles.map(({ z: iz, l }, i) => (
            <mesh key={i} material={ice} position={[s * (w / 2 + 0.3), h - 0.42 - l / 2, iz]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.035, l, 6]} />
            </mesh>
          ))}
          <Window position={[s * w * 0.3, h * 0.52, d / 2 + 0.03]} />
          <Window position={[s * (w / 2 + 0.03), h * 0.52, -d * 0.18]} rotation={(s * Math.PI) / 2} />
          <Window position={[s * (w / 2 + 0.03), h * 0.52, d * 0.24]} rotation={(s * Math.PI) / 2} />
        </group>
      ))}
      <mesh geometry={box} material={wood} position={[0, h, d / 2 + 0.01]} scale={[w, 0.17, 0.12]} />
      <Window position={[0, h + rise * 0.36, d / 2 + 0.03]} w={0.5} h={0.6} />
      {/* porte et couronne */}
      <group position={[0, 0.3, d / 2 + 0.03]}>
        <mesh geometry={box} material={wood} position={[0, 0.72, 0]} scale={[0.92, 1.56, 0.1]} />
        <mesh geometry={box} material={ribbon} position={[0, 0.68, 0.02]} scale={[0.74, 1.42, 0.12]} />
        <mesh geometry={wreath} material={holly} position={[0, 0.98, 0.12]} />
        <mesh geometry={ball} material={ribbon} position={[0, 0.8, 0.17]} scale={0.055} />
        <mesh geometry={snowSlab} material={snow} position={[0, -0.2, 0.45]} scale={[1.3, 0.24, 0.9]} receiveShadow />
      </group>
      <group position={[w * 0.24, h + rise * 0.72, -d * 0.2]}>
        <mesh geometry={box} material={stone} position={[0, 0.2, 0]} scale={[0.5, 1.5, 0.5]} castShadow />
        <mesh geometry={snowSlab} material={snow} position={[0, 0.98, 0]} scale={[0.64, 0.2, 0.64]} />
        <group position={[0, 1.1, 0]}>
          <Smoke seed={seed} />
        </group>
      </group>
      <Garland points={bulbs} size={0.055} offset={seed} />
      {/* lumière des fenêtres étalée sur la neige */}
      <mesh position={[0, 0.17, d / 2 + 1.7]} rotation={[-Math.PI / 2, 0, 0]} scale={[w * 1.9, 5, 1]}>
        <planeGeometry />
        <meshBasicMaterial map={glowTexture} color="#ff9440" transparent opacity={0.5} {...addLight} depthWrite={false} />
      </mesh>
    </group>
  );
};

const LampPost: React.FC<{ spot: [number, number] }> = ({ spot: [x, z] }) => (
  <group position={[x, groundHeight(x, z), z]}>
    <mesh material={iron} position={[0, 1.2, 0]} castShadow>
      <cylinderGeometry args={[0.045, 0.08, 2.5, 10]} />
    </mesh>
    <mesh geometry={box} material={lit} position={[0, 2.6, 0]} scale={[0.22, 0.32, 0.22]} />
    <mesh material={iron} position={[0, 2.84, 0]} rotation={[0, Math.PI / 4, 0]}>
      <coneGeometry args={[0.27, 0.2, 4]} />
    </mesh>
    <mesh geometry={ball} material={snow} position={[0, 2.92, 0]} scale={[0.17, 0.09, 0.17]} />
    <Glow position={[0, 2.6, 0]} size={2.6} color="#ffb050" opacity={0.85} />
    <mesh position={[0, 0.12, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={5}>
      <planeGeometry />
      <meshBasicMaterial map={glowTexture} color="#ff9a48" transparent opacity={0.42} {...addLight} depthWrite={false} />
    </mesh>
  </group>
);

const carrot = new THREE.MeshStandardMaterial({ color: "#f07a1c", roughness: 0.7 });
const coal = new THREE.MeshStandardMaterial({ color: "#15151a", roughness: 0.6 });

const Snowman: React.FC<{ spot: [number, number]; rotation: number }> = ({ spot: [x, z], rotation }) => (
  <group position={[x, groundHeight(x, z), z]} rotation={[0, rotation, 0]}>
    {[
      [0.4, 0.55],
      [1.08, 0.4],
      [1.6, 0.28],
    ].map(([y, r]) => (
      <mesh key={y} geometry={ball} material={snow} position={[0, y, 0]} scale={r} castShadow receiveShadow />
    ))}
    <mesh material={carrot} position={[0, 1.6, 0.4]} rotation={[Math.PI / 2, 0, 0]}>
      <coneGeometry args={[0.05, 0.34, 10]} />
    </mesh>
    {[-0.1, 0.1].map((e) => (
      <mesh key={e} geometry={ball} material={coal} position={[e, 1.69, 0.25]} scale={0.036} />
    ))}
    {[0.95, 1.12, 1.29].map((y) => (
      <mesh key={y} geometry={ball} material={coal} position={[0, y, 0.38 - Math.abs(y - 1.1) * 0.2]} scale={0.04} />
    ))}
    <mesh material={ribbon} position={[0, 1.38, 0]} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[0.25, 0.07, 10, 24]} />
    </mesh>
    <mesh material={coal} position={[0, 1.98, 0]} castShadow>
      <cylinderGeometry args={[0.2, 0.22, 0.34, 20]} />
    </mesh>
    <mesh material={coal} position={[0, 1.82, 0]}>
      <cylinderGeometry args={[0.34, 0.34, 0.04, 24]} />
    </mesh>
  </group>
);

const churchRoof = lathe([[1.5, 0], [0.9, 1.4], [0.35, 3.4], [0.02, 5]], 4);

const Church: React.FC = () => (
  <group position={[-3.5, groundHeight(-3.5, -30), -30]}>
    <mesh geometry={box} material={stone} position={[0, 3.2, 0]} scale={[2, 6.6, 2]} />
    <mesh geometry={churchRoof} material={snow} position={[0, 6.4, 0]} rotation={[0, Math.PI / 4, 0]} />
    <mesh geometry={star} material={lit} position={[0, 11.6, 0]} scale={1.5} />
    <Glow position={[0, 11.6, 0]} size={4} color="#ffd27a" />
    <Window position={[0, 5, 1.03]} w={0.7} h={1.2} />
    <Window position={[0, 2.6, 1.03]} w={0.7} h={1.2} />
    <House position={[4.2, -30.5]} size={[4.4, 3, 5]} color="#b9a68e" seed={9} />
  </group>
);

// -------------------------------------------------------------- relief
/** Rue plate au centre, congères sur les côtés, collines au fond. */
export function groundHeight(x: number, z: number) {
  const away = THREE.MathUtils.smoothstep(Math.abs(x), 2.5, 9);
  const far = THREE.MathUtils.smoothstep(Math.hypot(x, z + 8), 30, 80);
  return (
    away * (0.28 * Math.sin(x * 0.55 + z * 0.3) + 0.2 * Math.sin(z * 0.62 - x * 0.2) + 0.25) +
    far * (9 + 5 * Math.sin(x * 0.07 + 1) + 3.5 * Math.sin(z * 0.09))
  );
}

const ground = (() => {
  const g = new THREE.PlaneGeometry(220, 220, 260, 260);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  const rnd = seeded("ground");
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const z = p.getZ(i);
    const track = Math.abs(Math.abs(x) - 0.75) < 0.5 ? -0.05 : 0;
    p.setY(i, groundHeight(x, z) + track + (rnd() - 0.5) * 0.05);
  }
  g.computeVertexNormals();
  return g;
})();

const isFree = (x: number, z: number) =>
  Math.abs(x) > 14 || (Math.abs(x) > 9.6 && z < 8) || z < -36;

const forest: Spot[] = (() => {
  const rnd = seeded("forest");
  const spots: Spot[] = [];
  while (spots.length < 230) {
    const x = (rnd() - 0.5) * 130;
    const z = -75 + rnd() * 100;
    if (isFree(x, z)) spots.push([x, z, 0.9 + rnd() * 1.1]);
  }
  return spots;
})();

/** Le village, avec sa rue centrée sur x = 0 et la maison principale au bout. */
export const Village: React.FC = () => (
  <>
    <mesh geometry={ground} material={snow} receiveShadow />
    <Forest spots={forest} />
    <House position={[0, -12]} size={[4.6, 2.7, 4.2]} color="#e3cda6" seed={1} />
    <House position={[-6.6, -6]} rotation={0.75} color="#b5654a" seed={2} />
    <House position={[6.8, -5.5]} rotation={-0.75} color="#8fa7b5" seed={3} />
    <House position={[-7.2, 2]} rotation={1.15} color="#d9b36a" seed={4} />
    <House position={[7.4, 2.6]} rotation={-1.15} color="#c98a6a" seed={5} />
    <House position={[-8, 10.5]} rotation={1.3} color="#9db08c" seed={6} />
    <House position={[8.2, 11]} rotation={-1.3} color="#dcc7a4" seed={7} />
    <House position={[8.5, -17]} rotation={-0.4} color="#b5654a" seed={8} />
    <House position={[-10, -18]} rotation={0.4} color="#dcc7a4" seed={10} />
    <Church />
    <ChristmasTree spot={[-3.7, -8.6, 0.85]} />
    <ChristmasTree spot={[3.9, -8.4, 0.95]} offset={2} />
    <ChristmasTree spot={[-5, -1.9, 0.7]} offset={1} />
    <ChristmasTree spot={[4.9, 6.8, 0.7]} offset={3} />
    <LampPost spot={[-2.5, -3.6]} />
    <LampPost spot={[2.5, -1]} />
    <LampPost spot={[-4.3, 0.2]} />
    <LampPost spot={[2.7, 9.5]} />
    <Snowman spot={[3.5, 3.2]} rotation={-0.5} />
  </>
);
