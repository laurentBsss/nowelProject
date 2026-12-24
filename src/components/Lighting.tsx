import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect } from "react";
import * as THREE from "three";

/** Lune froide en contre-jour, lumière chaude des maisons en face. */
export const Lighting: React.FC<{
  target?: [number, number, number];
  warm?: number;
  moon?: number;
  moonFrom?: [number, number, number];
  warmFrom?: [number, number, number];
  shadowSize?: number;
}> = ({
  target = [0, 0, 0],
  warm = 2.6,
  moon = 1.6,
  moonFrom = [-7, 11, -8],
  warmFrom = [4, 5, 7],
  shadowSize = 4,
}) => {
  const { gl, scene } = useThree();
  // Petit environnement peint : reflets dans les yeux, la boucle et le vernis.
  useLayoutEffect(() => {
    const room = new THREE.Scene();
    room.background = new THREE.Color("#0e1a3a");
    const panel = (color: string, power: number, x: number, y: number, z: number, s: number) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(s),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(color).multiplyScalar(power),
        }),
      );
      m.position.set(x, y, z);
      room.add(m);
    };
    panel("#ffc27a", 7, 5, 3, 6, 1.8);
    panel("#9fc0ff", 5, -6, 6, -3, 2);
    panel("#ffffff", 5, -3, 6, 6, 1.1);
    panel("#6f86b8", 0.9, 0, -9, 0, 6);
    const pmrem = new THREE.PMREMGenerator(gl);
    const target = pmrem.fromScene(room, 0.05);
    scene.environment = target.texture;
    scene.environmentIntensity = 0.6;
    pmrem.dispose();
    return () => target.dispose();
  }, [gl, scene]);
  const at = (p: [number, number, number]): [number, number, number] => [
    target[0] + p[0],
    target[1] + p[1],
    target[2] + p[2],
  ];
  const aim = React.useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <primitive object={aim} position={target} />
      <hemisphereLight args={["#6d8fdc", "#6a6070", 1.2]} />
      <directionalLight
        target={aim}
        position={at(warmFrom)}
        color="#ffcf9a"
        intensity={warm}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
        shadow-radius={5}
        shadow-camera-left={-shadowSize}
        shadow-camera-right={shadowSize}
        shadow-camera-top={shadowSize}
        shadow-camera-bottom={-shadowSize}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
      />
      <directionalLight target={aim} position={at(moonFrom)} color="#8fb2ff" intensity={moon} />
    </>
  );
};
