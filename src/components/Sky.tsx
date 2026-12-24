import React, { useMemo } from "react";
import { useCurrentFrame } from "remotion";
import * as THREE from "three";
import { addLight, glowTexture, seeded } from "../utils/geometry";
import { Glow } from "./Glow";

const dome = new THREE.ShaderMaterial({
  side: THREE.BackSide,
  depthWrite: false,
  fog: false,
  uniforms: {
    top: { value: new THREE.Color("#050b24") },
    middle: { value: new THREE.Color("#12265c") },
    low: { value: new THREE.Color("#4a5a9c") },
  },
  vertexShader:
    "varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `varying vec3 p; uniform vec3 top,middle,low;
    void main(){ float h=normalize(p).y;
      vec3 c=mix(low,middle,smoothstep(-.02,.22,h)); c=mix(c,top,smoothstep(.18,.75,h));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
});

const moonTexture = (() => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d") as CanvasRenderingContext2D;
  const rnd = seeded("moon");
  ctx.fillStyle = "#fff6df";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 46; i++) {
    const [x, y, r] = [rnd() * 512, rnd() * 512, 12 + rnd() * 70];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(190,180,170,.42)");
    g.addColorStop(0.7, "rgba(200,190,175,.2)");
    g.addColorStop(1, "rgba(200,190,175,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
})();

export const Moon: React.FC<{
  position: [number, number, number];
  size: number;
}> = ({ position, size }) => (
  <group position={position}>
    <Glow position={[0, 0, -size]} size={size * 7} color="#7f9be8" opacity={0.5} />
    <Glow position={[0, 0, -size]} size={size * 3.6} color="#ffeec4" opacity={0.55} />
    <mesh onUpdate={(m) => m.lookAt(0, 4, 0)}>
      <circleGeometry args={[size / 2, 64]} />
      <meshBasicMaterial map={moonTexture} fog={false} toneMapped={false} />
    </mesh>
  </group>
);

const stars = Array.from({ length: 5 }, (_, layer) => {
  const rnd = seeded(`stars${layer}`);
  const p: number[] = [];
  for (let i = 0; i < 260; i++) {
    const a = rnd() * Math.PI * 2;
    const h = 0.03 + 0.97 * rnd() ** 1.3;
    const r = Math.sqrt(1 - h * h);
    p.push(Math.cos(a) * r * 190, h * 190, Math.sin(a) * r * 190);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
  return g;
});

export const Sky: React.FC = () => {
  const frame = useCurrentFrame();
  const geometry = useMemo(() => new THREE.SphereGeometry(200, 32, 24), []);
  return (
    <>
      <mesh geometry={geometry} material={dome} renderOrder={-10} />
      {stars.map((g, i) => (
        <points key={i} geometry={g} renderOrder={-9}>
          <pointsMaterial
            map={glowTexture}
            color={i % 2 ? "#dfe8ff" : "#fff3d6"}
            size={1.3 + i * 0.45}
            transparent
            opacity={0.7 + 0.3 * Math.sin(frame * (0.07 + 0.02 * i) + i * 2)}
            depthWrite={false}
            {...addLight}
            fog={false}
          />
        </points>
      ))}
    </>
  );
};
