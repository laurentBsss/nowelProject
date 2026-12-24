import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";

type V3 = THREE.Vector3;

/** Poils : la normale vient de la surface porteuse, jamais du dos du triangle. */
export const furMaterial = (color: string) => {
  const m = new THREE.MeshStandardMaterial({
    color,
    vertexColors: true,
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  m.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <normal_fragment_begin>",
      THREE.ShaderChunk.normal_fragment_begin.replace(
        "gl_FrontFacing ? 1.0 : - 1.0",
        "1.0",
      ),
    );
  };
  return m;
};

export const v = (x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z);

/** Générateur déterministe : chaque onglet de rendu doit obtenir le même décor. */
export const seeded = (seed: string) => {
  let a = 0;
  for (const c of seed) a = (Math.imul(a, 31) + c.charCodeAt(0)) | 0;
  return () => {
    // mulberry32 : random() de Remotion hache une chaîne, trop lent ici.
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export type Strand = {
  points: V3[];
  normal: V3;
  width: number;
  shade: number;
};

/** Mèches effilées (en relief, ou rubans plats moins coûteux) fusionnées. */
export const strandsGeometry = (
  strands: Strand[],
  rootShade = 0.62,
  ribbon = false,
) => {
  const section = ribbon
    ? [
        [-1, 0],
        [1, 0],
      ]
    : [
        [-1, 0],
        [0, 0.9],
        [1, 0],
      ];
  const n0 = section.length;
  const pos: number[] = [];
  const nor: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const side = v(0, 0, 0);
  const n = v(0, 0, 0);
  for (const { points, normal, width, shade } of strands) {
    const start = pos.length / 3;
    const last = points.length - 1;
    points.forEach((p, i) => {
      const t = i / last;
      const tangent = points[Math.min(i + 1, last)]
        .clone()
        .sub(points[Math.max(i - 1, 0)])
        .normalize();
      side.crossVectors(tangent, normal).normalize();
      const w = width * (i === last ? 0.08 : Math.sin(Math.PI * (0.3 + 0.62 * t)));
      const c = shade * (rootShade + (1 - rootShade) * Math.min(1, t * 1.6));
      for (const [s, h] of section) {
        pos.push(
          p.x + (side.x * s + normal.x * h) * w,
          p.y + (side.y * s + normal.y * h) * w,
          p.z + (side.z * s + normal.z * h) * w,
        );
        n.copy(normal).addScaledVector(side, s * 0.55).normalize();
        nor.push(n.x, n.y, n.z);
        col.push(c, c, c);
      }
      if (i < last) {
        for (let k = 0; k < n0 - 1; k++) {
          const a = start + i * n0 + k;
          idx.push(a, a + 1, a + n0);
          if (i < last - 1) idx.push(a + 1, a + n0 + 1, a + n0);
        }
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
};

/** Fourrure posée sur n'importe quelle surface. */
export const furGeometry = (
  base: THREE.BufferGeometry,
  seed: string,
  count: number,
  length: number,
  width: number,
  droop = 0.25,
) => {
  const rnd = seeded(seed);
  const sampler = new MeshSurfaceSampler(new THREE.Mesh(base)).build();
  // Méthode absente des types de three.
  Object.assign(sampler, { randomFunction: rnd });
  const strands: Strand[] = [];
  for (let i = 0; i < count; i++) {
    const p = v(0, 0, 0);
    const n = v(0, 0, 0);
    sampler.sample(p, n);
    const jitter = () => (rnd() - 0.5) * 1.3;
    const d = n
      .clone()
      .add(v(jitter(), jitter() - droop, jitter()))
      .normalize();
    const l = length * (0.6 + 0.7 * rnd());
    const mid = p.clone().addScaledVector(n, l * 0.45).addScaledVector(d, l * 0.2);
    const tip = mid.clone().addScaledVector(d, l * 0.5);
    tip.y -= droop * l * 0.4;
    strands.push({
      points: [p.addScaledVector(n, -length * 0.15), mid, tip],
      normal: n,
      width: width * (0.7 + 0.6 * rnd()),
      shade: 0.9 + 0.1 * rnd(),
    });
  }
  return strandsGeometry(strands, 0.62, true);
};

/** Surface tendue le long d'une courbe avec un rayon variable. */
export const loft = (
  spine: V3[],
  radius: (t: number) => number,
  segments = 28,
  radial = 28,
) => {
  const curve = new THREE.CatmullRomCurve3(spine);
  const g = new THREE.TubeGeometry(curve, segments, 1, radial, false);
  const p = g.attributes.position;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const c = curve.getPointAt(t);
    const r = radius(t);
    for (let j = 0; j <= radial; j++) {
      const k = i * (radial + 1) + j;
      p.setXYZ(
        k,
        c.x + (p.getX(k) - c.x) * r,
        c.y + (p.getY(k) - c.y) * r,
        c.z + (p.getZ(k) - c.z) * r,
      );
    }
  }
  g.computeVertexNormals();
  return g;
};

export const lathe = (profile: [number, number][], segments = 56) =>
  new THREE.LatheGeometry(
    new THREE.SplineCurve(
      profile.map(([r, y]) => new THREE.Vector2(r, y)),
    ).getPoints(48),
    segments,
  );

const canvasTexture = (
  size: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  draw(canvas.getContext("2d") as CanvasRenderingContext2D);
  return new THREE.CanvasTexture(canvas);
};

/** Halo rond, utilisé pour les lumières, la neige et la fumée. */
export const glowTexture = canvasTexture(128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.18, "rgba(255,255,255,.55)");
  g.addColorStop(0.45, "rgba(255,255,255,.16)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
});

/** Bouffée au bord très fondu : nuages et fumée. */
export const puffTexture = canvasTexture(128, (ctx) => {
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (let i = 0; i <= 10; i++) {
    const a = (0.5 + 0.5 * Math.cos((Math.PI * i) / 10)) ** 1.3;
    g.addColorStop(i / 10, `rgba(255,255,255,${a})`);
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
});

/** Grain de tissu. */
export const clothTexture = canvasTexture(256, (ctx) => {
  const rnd = seeded("cloth");
  const image = ctx.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data.fill(110 + rnd() * 90, i, i + 3);
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
});
clothTexture.wrapS = clothTexture.wrapT = THREE.RepeatWrapping;
clothTexture.repeat.set(7, 4);

/** Lumière ajoutée sans toucher à l'alpha : pas de points noirs sur fond transparent. */
export const addLight = {
  blending: THREE.CustomBlending,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
} as const;
