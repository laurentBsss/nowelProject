import { useThree } from "@react-three/fiber";
import React, { useLayoutEffect } from "react";
import type { PerspectiveCamera } from "three";

type Point = readonly [number, number, number];

export const Camera: React.FC<{ from: Point; to: Point; fov: number }> = ({
  from,
  to,
  fov,
}) => {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  useLayoutEffect(() => {
    camera.fov = fov;
    camera.near = 0.1;
    camera.far = 400;
    camera.position.set(...from);
    camera.lookAt(...to);
    camera.updateProjectionMatrix();
  });
  return null;
};
