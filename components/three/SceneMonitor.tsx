"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import type { Object3D } from "three";
import { useGameStore, type SceneNode } from "@/store/useGameStore";

const serializeNode = (object: Object3D): SceneNode => ({
  uuid: object.uuid,
  name: object.name || object.type,
  type: object.type,
  children: object.children.map(serializeNode),
});

const serializeScene = (root: Object3D): SceneNode[] =>
  root.children.map(serializeNode);

export function SceneMonitor() {
  const { scene } = useThree();
  const setSceneGraph = useGameStore((state) => state.setSceneGraph);
  const previousSignature = useRef<string>("");

  useFrame(() => {
    const graph = serializeScene(scene);
    const signature = JSON.stringify(graph);

    if (signature !== previousSignature.current) {
      previousSignature.current = signature;
      setSceneGraph(graph);
    }
  }, -1);

  return null;
}

