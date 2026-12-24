import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import {
  clothTexture,
  furGeometry,
  furMaterial,
  lathe,
  loft,
  seeded,
  strandsGeometry,
  v,
  type Strand,
} from "../utils/geometry";

/** Rotations [épauleX, épauleZ, coudeX, coudeZ], bras le long du corps à 0. */
export type ArmPose = readonly [number, number, number, number];

export type SantaPose = {
  /** [ouverture, étirement], de 0 à 1. */
  mouth: readonly [number, number];
  smile: number;
  /** Fermeture de chaque paupière, de 0 à 1. */
  lids: readonly [number, number];
  gaze: readonly [number, number];
  brow: number;
  head: readonly [number, number, number];
  /** Bras à gauche (-x) puis à droite (+x) de l'image quand il est de face. */
  arms: readonly [ArmPose, ArmPose];
  /** Ouverture des doigts, de 0 (détendus) à 1. */
  fingers: number;
  /** Inclinaison du buste sur le côté. */
  lean: number;
  /** 0 = debout, 1 = assis. */
  sit: number;
};

export const REST_ARM: ArmPose = [-0.2, 0.62, -0.45, -0.55];

/** Mains sur le ventre, pour rire. */
export const BELLY: ArmPose = [-0.62, 0.62, -0.75, -1.15];

export const NEUTRAL: SantaPose = {
  mouth: [0, 0.6],
  smile: 0.8,
  lids: [0, 0],
  gaze: [0, 0],
  brow: 0,
  head: [0, 0, 0],
  arms: [REST_ARM, REST_ARM],
  fingers: 0.2,
  lean: 0,
  sit: 0,
};

// Une seule palette et une seule géométrie : apparence identique partout.
const SKIN = "#dba27a";
const RED = "#a30b12";
const FUR = "#fbf7f0";

const skin = new THREE.MeshStandardMaterial({
  color: "#ffffff",
  vertexColors: true,
  roughness: 0.62,
});
const skinPlain = new THREE.MeshStandardMaterial({
  color: SKIN,
  roughness: 0.62,
});
const noseSkin = new THREE.MeshStandardMaterial({
  color: "#dc8f6c",
  roughness: 0.55,
});
const velvet = new THREE.MeshPhysicalMaterial({
  color: RED,
  roughness: 0.85,
  sheen: 1,
  sheenRoughness: 0.4,
  sheenColor: new THREE.Color("#ff6a5a"),
  bumpMap: clothTexture,
  bumpScale: 0.6,
  side: THREE.DoubleSide,
});
const fur = furMaterial(FUR);
const furBase = new THREE.MeshStandardMaterial({
  color: "#ded8d0",
  roughness: 1,
  side: THREE.DoubleSide,
});
const leather = new THREE.MeshStandardMaterial({
  color: "#17120f",
  roughness: 0.38,
});
const gold = new THREE.MeshStandardMaterial({
  color: "#e9b44a",
  roughness: 0.25,
  metalness: 0.85,
});
const glove = new THREE.MeshStandardMaterial({
  color: "#f4f1ec",
  roughness: 0.9,
  bumpMap: clothTexture,
  bumpScale: 0.4,
});
const eyeWhite = new THREE.MeshStandardMaterial({
  color: "#fffdf8",
  roughness: 0.15,
});
const iris = new THREE.MeshStandardMaterial({
  color: "#6b3d18",
  roughness: 0.2,
});
const lash = new THREE.MeshStandardMaterial({
  color: "#4a2616",
  roughness: 0.8,
});
const pupil = new THREE.MeshBasicMaterial({ color: "#080403" });
const sparkle = new THREE.MeshBasicMaterial({ color: "#ffffff" });
const mouthDark = new THREE.MeshBasicMaterial({
  color: "#3a0a0c",
  side: THREE.DoubleSide,
});
const teeth = new THREE.MeshStandardMaterial({
  color: "#fff8ee",
  roughness: 0.3,
  side: THREE.DoubleSide,
});
const tongue = new THREE.MeshStandardMaterial({
  color: "#c8505a",
  roughness: 0.5,
  side: THREE.DoubleSide,
});
const lip = new THREE.MeshStandardMaterial({
  color: "#b5594c",
  roughness: 0.45,
});

const sphere = new THREE.SphereGeometry(1, 40, 32);

// --------------------------------------------------------------- visage
/** Crâne sculpté par bosses gaussiennes, joues rosées peintes aux sommets. */
const headGeometry = (() => {
  const g = new THREE.SphereGeometry(1, 128, 96);
  const p = g.attributes.position;
  const colors: number[] = [];
  const base = new THREE.Color(SKIN);
  const rose = new THREE.Color("#d8584a");
  const bump = (x: number, y: number, cx: number, cy: number, s: number) =>
    Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / (2 * s * s));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const front = Math.max(0, z);
    const cheeks = bump(Math.abs(x), y, 0.5, -0.16, 0.17) * front;
    const sockets = bump(Math.abs(x), y, 0.31, 0.13, 0.13) * front;
    const ridge = bump(Math.abs(x) * 0.6, y, 0.19, 0.36, 0.1) * front;
    const k = 1 + 0.17 * cheeks - 0.1 * sockets + 0.05 * ridge;
    p.setXYZ(i, x * 0.94 * k, y * k, z * 0.92 * k);
    const c = base
      .clone()
      .lerp(rose, Math.min(0.62, 0.85 * bump(Math.abs(x), y, 0.53, -0.16, 0.16) * front));
    c.multiplyScalar(1 - 0.18 * sockets);
    colors.push(c.r, c.g, c.b);
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
})();

/** Surface de la barbe : u = d'une oreille à l'autre, t = racine vers pointe. */
const beardPoint = (u: number, t: number) => {
  const a = Math.abs(u);
  const rootY = -0.7 + 0.95 * a ** 1.35;
  const tipY = -1.95 + 1.15 * a ** 1.7;
  const y = rootY + (tipY - rootY) * t;
  const face = 0.95 * Math.sqrt(1 - Math.min(0.62, (rootY * rootY) / 1.05));
  const r =
    face * (1 - t) + 0.62 * t + 0.36 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05));
  const theta = u * 1.85 * (1 - 0.5 * t * (1 - 0.3 * a));
  const locks =
    0.045 * Math.sin(u * 15 + 1.8 * Math.sin(t * 5 + u * 4)) * Math.min(1, t * 3);
  const rr = r + locks;
  return v(
    Math.sin(theta) * rr * (1 - 0.25 * t * t),
    y,
    Math.cos(theta) * rr * 0.92 + 0.02 + 0.12 * t,
  );
};

const beardNormal = (u: number, t: number) => {
  const e = 0.012;
  const du = beardPoint(u + e, t).sub(beardPoint(u - e, t));
  const dt = beardPoint(u, t + e).sub(beardPoint(u, t - e));
  return dt.cross(du).normalize();
};

const beardBase = (() => {
  const g = new THREE.PlaneGeometry(1, 1, 90, 30);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const t = 0.5 - p.getY(i);
    const q = beardPoint(u, t).addScaledVector(beardNormal(u, t), -0.03);
    p.setXYZ(i, q.x, q.y, q.z);
  }
  g.computeVertexNormals();
  return g;
})();

const beardStrands = (() => {
  const rnd = seeded("beard");
  const strands: Strand[] = [];
  for (let i = 0; i < 5200; i++) {
    const u = (rnd() * 2 - 1) * 0.99;
    const t0 = rnd() ** 1.15 * 0.86 - 0.03;
    const len = 0.22 + 0.2 * rnd();
    const lift = 0.015 + 0.05 * rnd();
    const phase = rnd() * 6;
    const curl = 0.012 + 0.02 * rnd();
    const points = [0, 1, 2, 3, 4, 5].map((k) => {
      const s = k / 5;
      const t = t0 + len * s;
      const uu = u + curl * Math.sin(phase + s * 4) * s;
      return beardPoint(uu, t).addScaledVector(
        beardNormal(uu, t),
        lift * Math.sin(Math.PI * Math.min(0.9, s + 0.12)),
      );
    });
    strands.push({
      points,
      normal: beardNormal(u, t0 + len / 2),
      width: 0.013 + 0.012 * rnd(),
      shade: 0.8 + 0.2 * rnd(),
    });
  }
  return strandsGeometry(strands, 0.8);
})();

/** Une moitié de moustache (côté +x), retroussée au bout. */
const moustache = (() => {
  const rnd = seeded("moustache");
  const curve = new THREE.CatmullRomCurve3([
    v(0.0, -0.29, 1.03),
    v(0.17, -0.33, 1.07),
    v(0.36, -0.43, 1.0),
    v(0.55, -0.47, 0.84),
    v(0.7, -0.36, 0.68),
  ]);
  const strands: Strand[] = [];
  for (let i = 0; i < 1100; i++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd());
    const t0 = rnd() * 0.5;
    const len = 0.35 + 0.25 * rnd();
    const points = [0, 1, 2, 3, 4, 5].map((k) => {
      const t = Math.min(1, t0 + (len * k) / 5);
      const thick = 0.115 * Math.sin(Math.PI * (0.2 + 0.76 * t));
      return curve
        .getPointAt(t)
        .add(v(0, Math.cos(a) * r * thick, Math.sin(a) * r * thick * 0.8));
    });
    strands.push({
      points,
      normal: v(0.15, Math.cos(a) * r * 0.9, 0.6 + Math.sin(a) * r * 0.5).normalize(),
      width: 0.01 + 0.01 * rnd(),
      shade: 0.76 + 0.24 * rnd(),
    });
  }
  return strandsGeometry(strands, 0.85);
})();

const eyebrow = (() => {
  const rnd = seeded("brow");
  const strands: Strand[] = [];
  for (let i = 0; i < 420; i++) {
    const s = rnd();
    const x = -0.2 + 0.36 * s;
    const y = 0.07 * Math.sin(Math.PI * (0.25 + 0.65 * s)) + (rnd() - 0.5) * 0.09 * Math.sin(Math.PI * (0.2 + 0.7 * s));
    const at = (d: number) =>
      v(x + d, y + 0.05 * d - d * d * 1.2, 0.045 * Math.sin(d * 22) - 0.4 * (x + d) ** 2);
    strands.push({
      points: [at(0), at(0.05), at(0.1), at(0.15)],
      normal: v(0, 0.35, 1).normalize(),
      width: 0.0075,
      shade: 0.78 + 0.22 * rnd(),
    });
  }
  return strandsGeometry(strands, 0.88);
})();

const hair = furGeometry(
  new THREE.SphereGeometry(1, 40, 24, Math.PI * 0.97, Math.PI * 1.06, 1.1, 1.15),
  "hair",
  2600,
  0.3,
  0.014,
  1.1,
);

const Eye: React.FC<{
  side: 1 | -1;
  lid: number;
  smile: number;
  gaze: readonly [number, number];
}> = ({ side, lid, smile, gaze }) => (
  <group position={[side * 0.31, 0.12, 0.78]} rotation={[0, side * 0.16, 0]} scale={1.16}>
    <group rotation={[-gaze[1] * 0.4, gaze[0] * 0.5 - side * 0.16, 0]}>
      <mesh geometry={sphere} material={eyeWhite} scale={0.165} />
      <mesh material={iris} rotation={[Math.PI / 2, 0, 0]}>
        <sphereGeometry args={[0.1685, 32, 12, 0, Math.PI * 2, 0, 0.6]} />
      </mesh>
      <mesh material={pupil} rotation={[Math.PI / 2, 0, 0]}>
        <sphereGeometry args={[0.171, 32, 12, 0, Math.PI * 2, 0, 0.33]} />
      </mesh>
    </group>
    <mesh geometry={sphere} material={sparkle} position={[0.045, 0.06, 0.158]} scale={0.02} />
    <mesh geometry={sphere} material={sparkle} position={[-0.04, -0.045, 0.163]} scale={0.009} />
    <mesh material={skinPlain} rotation={[-0.6 + lid * 0.9, 0, 0]}>
      <sphereGeometry args={[0.183, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2]} />
      {/* bord de la paupière : rend le regard et le clin d'œil lisibles */}
      <mesh material={lash} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.183, 0.0085, 8, 36, Math.PI]} />
      </mesh>
    </mesh>
    <mesh material={skinPlain} rotation={[0.6 - smile * 0.26 - lid * 0.26, 0, 0]}>
      <sphereGeometry
        args={[0.18, 36, 18, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]}
      />
    </mesh>
  </group>
);

/** Bande tendue entre deux contours, plaquée sur l'avant du visage. */
const faceStrip = (
  w: number,
  top: (s: number) => number,
  bottom: (s: number) => number,
  z: number,
) => {
  const g = new THREE.PlaneGeometry(1, 1, 24, 8);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const s = p.getX(i) * 2;
    const k = 0.5 - p.getY(i);
    const x = s * w;
    const y = top(s) + (bottom(s) - top(s)) * k;
    p.setXYZ(i, x, y, z - 0.42 * x * x);
  }
  g.computeVertexNormals();
  return g;
};

const Mouth: React.FC<{ mouth: readonly [number, number]; smile: number }> = ({
  mouth: [open, wide],
  smile,
}) => {
  const parts = useMemo(() => {
    const w = 0.17 + 0.1 * smile * (1 - open * 0.45) + 0.05 * wide;
    const gap = 0.035 + 0.05 * smile + 0.24 * open;
    const corner = (s: number) => 0.09 * smile * s * s;
    const round = (s: number) => Math.sqrt(Math.max(0, 1 - s * s));
    const top = (s: number) => -0.5 + corner(s);
    const bottom = (s: number) => top(s) - gap * round(s);
    const spine = [];
    for (let i = 0; i <= 16; i++) {
      const s = -1 + i / 8;
      const x = s * w;
      spine.push(v(x, bottom(s), 1.005 - 0.42 * x * x));
    }
    return {
      cavity: faceStrip(w, top, bottom, 0.99),
      teeth: faceStrip(
        w * 0.86,
        top,
        (s) => top(s) - Math.min(0.075, gap * 0.55) * round(s * 0.98) ** 0.6,
        1.0,
      ),
      tongue: faceStrip(
        w * 0.62,
        (s) => bottom(s * 0.62) + gap * 0.36 * round(s),
        (s) => bottom(s * 0.62),
        0.995,
      ),
      lip: loft(spine, (t) => 0.034 * Math.sin(Math.PI * (0.1 + 0.8 * t)) + 0.004, 24, 10),
    };
  }, [open, wide, smile]);
  return (
    <>
      <mesh geometry={parts.cavity} material={mouthDark} />
      <mesh geometry={parts.teeth} material={teeth} />
      <mesh geometry={parts.tongue} material={tongue} />
      <mesh geometry={parts.lip} material={lip} />
    </>
  );
};

const hatBand = new THREE.TorusGeometry(0.93, 0.15, 18, 60);
const hatBandFur = furGeometry(hatBand, "hatband", 11000, 0.12, 0.0085, 0.1);
const pompomFur = furGeometry(
  new THREE.SphereGeometry(0.17, 20, 16),
  "pompom",
  3200,
  0.13,
  0.0085,
  0.1,
);

const Hat: React.FC<{ sway: number }> = ({ sway }) => {
  const { cone, end } = useMemo(() => {
    const spine = [
      v(0, 0.42, -0.04),
      v(0, 0.85, -0.1),
      v(0.1 + sway * 0.15, 1.25, -0.16),
      v(0.48 + sway * 0.3, 1.48, -0.14),
      v(0.9 + sway * 0.35, 1.27, -0.04),
      v(1.1 + sway * 0.4, 0.84 + sway * 0.1, 0.06),
    ];
    return {
      cone: loft(
        spine,
        (t) =>
          0.93 * (1 - t) ** 0.85 + 0.07 + 0.018 * Math.sin(t * 34) * Math.min(1, t * 3) * (1 - t),
        44,
        40,
      ),
      end: spine[5],
    };
  }, [sway]);
  return (
    <group rotation={[-0.16, 0, -0.05]} position={[0, 0.06, 0]}>
      <mesh geometry={cone} material={velvet} castShadow />
      <group position={[0, 0.44, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={hatBand} material={furBase} castShadow />
        <mesh geometry={hatBandFur} material={fur} />
      </group>
      <group position={end}>
        <mesh geometry={sphere} material={furBase} scale={0.17} />
        <mesh geometry={pompomFur} material={fur} />
      </group>
    </group>
  );
};

const Head: React.FC<{ pose: SantaPose; sway: number }> = ({ pose, sway }) => {
  const { mouth, smile, lids, gaze, brow, head } = pose;
  const jaw = mouth[0];
  return (
    <group position={[0, 1.5, 0.02]} rotation={[head[0], head[1], head[2]]} scale={0.255}>
      <mesh geometry={headGeometry} material={skin} castShadow receiveShadow />
      <mesh geometry={sphere} material={noseSkin} position={[0, -0.08, 1.0]} scale={[0.175, 0.155, 0.17]} />
      {([-1, 1] as const).map((side) => (
        <group key={side}>
          <mesh
            geometry={sphere}
            material={noseSkin}
            position={[side * 0.13, -0.13, 0.95]}
            scale={[0.085, 0.075, 0.09]}
          />
          <mesh
            geometry={sphere}
            material={skinPlain}
            position={[side * 0.96, 0.02, -0.02]}
            scale={[0.09, 0.2, 0.13]}
          />
          <Eye side={side} lid={lids[side === -1 ? 0 : 1]} smile={smile} gaze={gaze} />
          <mesh
            geometry={eyebrow}
            material={fur}
            position={[side * 0.33, 0.37 + brow * 0.07, 0.93]}
            rotation={[-0.15, side * 0.3, side * (-0.05 - brow * 0.1)]}
            scale={[side * 1.05, 1.25, 1]}
          />
          <group
            scale={[side, 1, 1]}
            position={[0, 0.02 * smile + 0.015 * jaw, 0]}
            rotation={[0, 0, side * 0.05 * smile]}
          >
            <mesh geometry={moustache} material={fur} />
          </group>
        </group>
      ))}
      <Mouth mouth={mouth} smile={smile} />
      <group position={[0, -0.13 * jaw, 0]} rotation={[0.05 * jaw + 0.03 * sway, 0, 0.05 * sway]}>
        <mesh geometry={beardBase} material={furBase} castShadow receiveShadow />
        <mesh geometry={beardStrands} material={fur} receiveShadow />
      </group>
      <group position={[0, -0.05, -0.12]}>
        <mesh geometry={sphere} material={furBase} scale={[0.96, 0.95, 0.88]} />
        <mesh geometry={hair} material={fur} scale={[0.97, 0.95, 0.93]} />
      </group>
      <Hat sway={sway} />
    </group>
  );
};

// --------------------------------------------------------------- corps
const coatRadius: [number, number][] = [
  [0.4, 0.4],
  [0.42, 0.5],
  [0.435, 0.62],
  [0.435, 0.76],
  [0.395, 0.92],
  [0.33, 1.06],
  [0.27, 1.19],
  [0.15, 1.28],
  [0.02, 1.3],
];
const coat = (() => {
  const g = lathe(coatRadius, 96);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const a = Math.atan2(z, x);
    const hem = Math.max(0, 1 - (y - 0.4) / 0.3);
    const belly = z > 0 ? 0.07 * Math.exp(-((y - 0.78) ** 2) / 0.045) : 0;
    const k = 1 + 0.03 * hem * Math.sin(a * 11) + 0.008 * Math.sin(a * 5 + y * 22);
    p.setXYZ(i, x * k, y, z * k * (0.93 + belly * 2));
  }
  g.computeVertexNormals();
  return g;
})();

const hem = new THREE.TorusGeometry(0.405, 0.055, 14, 70);
const hemFur = furGeometry(hem, "hem", 9000, 0.045, 0.003, 0);
const cuff = new THREE.TorusGeometry(0.088, 0.036, 12, 30);
const cuffFur = furGeometry(cuff, "cuff", 3200, 0.034, 0.0026, 0);
const collar = new THREE.TorusGeometry(0.22, 0.06, 12, 40);
const collarFur = furGeometry(collar, "collar", 4200, 0.032, 0.003, 0.2);
/** Bande de fourrure verticale, sur le galbe du ventre. */
const placket = loft(
  [v(0, 0.42, 0.4), v(0, 0.56, 0.42), v(0, 0.76, 0.455), v(0, 0.93, 0.405), v(0, 1.08, 0.32)],
  () => 0.04,
  20,
  12,
);
const placketFur = furGeometry(placket, "placket", 4500, 0.034, 0.0026, 0.2);

const belt = new THREE.CylinderGeometry(0.437, 0.44, 0.095, 72, 1, true);
const finger = new THREE.CapsuleGeometry(0.021, 0.055, 6, 12);

const Arm: React.FC<{ side: 1 | -1; pose: ArmPose; fingers: number }> = ({
  side,
  pose: [sx, sz, ex, ez],
  fingers,
}) => (
  <group scale={[side, 1, 1]}>
    <group position={[0.27, 1.12, 0.01]} rotation={[sx, 0, sz]}>
      <mesh geometry={sphere} material={velvet} scale={[0.115, 0.12, 0.115]} castShadow />
      <mesh material={velvet} position={[0, -0.13, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.112, 0.092, 0.26, 28]} />
      </mesh>
      <group position={[0, -0.26, 0]} rotation={[ex, 0, ez]}>
        <mesh geometry={sphere} material={velvet} scale={0.093} castShadow />
        <mesh material={velvet} position={[0, -0.11, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.09, 0.088, 0.22, 28]} />
        </mesh>
        <group position={[0, -0.225, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh geometry={cuff} material={furBase} castShadow />
          <mesh geometry={cuffFur} material={fur} />
        </group>
        <group position={[0, -0.325, 0]}>
          <mesh geometry={sphere} material={glove} scale={[0.074, 0.088, 0.05]} castShadow />
          {[-1.5, -0.5, 0.5, 1.5].map((k) => (
            <mesh
              key={k}
              geometry={finger}
              material={glove}
              position={[k * 0.034 * (1 + fingers * 0.12), -0.098 + 0.007 * k * k, 0.008]}
              rotation={[-0.45 * (1 - fingers), 0, k * 0.13 * fingers]}
              castShadow
            />
          ))}
          <mesh
            geometry={finger}
            material={glove}
            position={[-0.078, -0.02, 0.02]}
            rotation={[-0.2, 0, -0.55 - 0.35 * fingers]}
            scale={1.15}
            castShadow
          />
        </group>
      </group>
    </group>
  </group>
);

const Leg: React.FC<{ side: 1 | -1; sit: number }> = ({ side, sit }) => (
  <group position={[side * 0.17, 0.52, 0]} rotation={[-1.35 * sit, 0, 0]}>
    <mesh material={velvet} position={[0, -0.12, 0]} castShadow>
      <cylinderGeometry args={[0.15, 0.13, 0.28, 24]} />
    </mesh>
    <group position={[0, -0.24, 0]} rotation={[1.35 * sit, 0, 0]}>
      <mesh material={leather} position={[0, -0.12, 0]} castShadow>
        <cylinderGeometry args={[0.115, 0.1, 0.22, 24]} />
      </mesh>
      <mesh
        geometry={sphere}
        material={leather}
        position={[side * 0.015, -0.21, 0.07]}
        scale={[0.115, 0.085, 0.19]}
        castShadow
      />
      <group rotation={[Math.PI / 2, 0, 0]} scale={1.28}>
        <mesh geometry={cuff} material={furBase} castShadow />
        <mesh geometry={cuffFur} material={fur} />
      </group>
    </group>
  </group>
);

/** Le Père Noël : pieds à l'origine, tourné vers +z, environ 2 m de haut. */
export const Santa: React.FC<{ pose: SantaPose }> = ({ pose }) => {
  const frame = useCurrentFrame();
  const breath = Math.sin(frame * 0.09);
  const sway =
    Math.sin(frame * 0.11) * 0.18 + pose.head[2] * -2.2 + pose.lean * -2 + pose.mouth[0] * 0.12;
  return (
    <group>
      <Leg side={-1} sit={pose.sit} />
      <Leg side={1} sit={pose.sit} />
      <group rotation={[0, 0, pose.lean]}>
        <group scale={[1 + 0.006 * breath, 1, 1 + 0.012 * breath + 0.02 * pose.mouth[0]]}>
          <mesh geometry={coat} material={velvet} castShadow receiveShadow />
          <group position={[0, 0.42, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.97, 1]}>
            <mesh geometry={hem} material={furBase} castShadow />
            <mesh geometry={hemFur} material={fur} />
          </group>
          <mesh geometry={placket} material={furBase} castShadow />
          <mesh geometry={placketFur} material={fur} />
          <mesh geometry={belt} material={leather} position={[0, 0.72, 0]} scale={[1.01, 1, 1.15]} />
          <group position={[0, 0.72, 0.525]} rotation={[-0.02, 0, 0]}>
            <mesh material={gold} rotation={[0, 0, Math.PI / 4]} castShadow>
              <torusGeometry args={[0.075, 0.015, 12, 4]} />
            </mesh>
            <mesh material={leather}>
              <boxGeometry args={[0.1, 0.1, 0.02]} />
            </mesh>
            <mesh material={gold} position={[0.02, 0, 0.012]}>
              <boxGeometry args={[0.07, 0.014, 0.014]} />
            </mesh>
          </group>
          <group position={[0, 1.24, 0.02]} rotation={[Math.PI / 2 + 0.15, 0, 0]}>
            <mesh geometry={collar} material={furBase} castShadow />
            <mesh geometry={collarFur} material={fur} />
          </group>
        </group>
        <Arm side={-1} pose={pose.arms[0]} fingers={pose.fingers} />
        <Arm side={1} pose={pose.arms[1]} fingers={pose.fingers} />
        <Head pose={pose} sway={sway} />
      </group>
    </group>
  );
};
