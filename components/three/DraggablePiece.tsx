"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import type { Mesh, Material, Group } from "three";
import { useGameStore, type BoardTile, type PieceState } from "@/store/useGameStore";

export function DraggablePiece({
  piece,
  model,
  tiles,
}: {
  piece: PieceState;
  model: Group;
  tiles: BoardTile[];
}) {
  const { camera, raycaster, pointer } = useThree();
  const setControlsEnabled = useGameStore((s) => s.setControlsEnabled);
  const upsertPiece = useGameStore((s) => s.upsertPiece);
  const setLastTouchedTile = useGameStore((s) => s.setLastTouchedTile);
  const addLog = useGameStore((s) => s.addLog);

  const groupRef = useRef<Group>(null);
  const [dragging, setDragging] = useState(false);
  const dragPlane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const dragPoint = useMemo(() => new THREE.Vector3(), []);
  const intersection = useMemo(() => new THREE.Vector3(), []);
  const baseYOffsetRef = useRef<number>(0);

  const instance = useMemo(() => {
    const clone = model.clone(true);
    clone.scale.setScalar(10);
    clone.traverse((c) => {
      const mesh = c as Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        const material = mesh.material as Material | Material[] | undefined;
        if (Array.isArray(material)) {
          mesh.material = material.map((m) => m.clone());
        } else if (material) {
          mesh.material = material.clone();
        }
      }
    });
    const bbox = new THREE.Box3().setFromObject(clone);
    baseYOffsetRef.current = -bbox.min.y;
    return clone;
  }, [model]);

  const snapToTile = useCallback(
    (pos: THREE.Vector3): BoardTile | undefined => {
      if (!tiles.length) return;
      let minD = Infinity;
      let closest: BoardTile | undefined;
      for (const t of tiles) {
        const tx = t.position[0];
        const tz = t.position[2];
        const d = (tx - pos.x) ** 2 + (tz - pos.z) ** 2;
        if (d < minD) {
          minD = d;
          closest = t;
        }
      }
      return closest;
    },
    [tiles],
  );

  const placeAtTile = useCallback(
    (tile: BoardTile) => {
      const [x, tileY, z] = tile.position;
      const y = tileY + (baseYOffsetRef.current || 0);
      if (groupRef.current) {
        groupRef.current.position.set(x, y, z);
      }
      upsertPiece({
        ...piece,
        tileName: tile.name,
        position: [x, y, z],
      });
      setLastTouchedTile(tile.name);
    },
    [piece, upsertPiece, setLastTouchedTile],
  );

  useEffect(() => {
    if (!groupRef.current) return;
    const tile = tiles.find((t) => t.name === piece.tileName);
    if (tile) {
      const [x, , z] = piece.position;
      const y = tile.position[1] + (baseYOffsetRef.current || 0);
      groupRef.current.position.set(x, y, z);
    } else {
      const [x, y, z] = piece.position;
      groupRef.current.position.set(x, y, z);
    }
  }, [piece.position, piece.tileName, tiles]);

  const onPointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      setDragging(true);
      setLastTouchedTile(piece.tileName);
      document.body.style.cursor = "grabbing";
      // disable orbit controls while dragging
      setControlsEnabled(false);
      raycaster.setFromCamera(pointer, camera);
      // constrain drag on plane at current tile height
      const currentY = groupRef.current?.position.y ?? 0;
      const tileY = currentY - (baseYOffsetRef.current || 0);
      dragPlane.set(new THREE.Vector3(0, 1, 0), -tileY);
      raycaster.ray.intersectPlane(dragPlane, dragPoint);
    },
    [
      camera,
      pointer,
      raycaster,
      dragPlane,
      dragPoint,
      piece.tileName,
      setLastTouchedTile,
      setControlsEnabled,
    ],
  );

  const onPointerMove = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!dragging || !groupRef.current) return;
      e.stopPropagation();
      raycaster.setFromCamera(pointer, camera);
      if (raycaster.ray.intersectPlane(dragPlane, intersection)) {
        const tileY = -dragPlane.constant;
        const y = tileY + (baseYOffsetRef.current || 0);
        groupRef.current.position.set(intersection.x, y, intersection.z);
      }
    },
    [camera, pointer, raycaster, dragPlane, intersection, dragging],
  );

  const onPointerUp = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!dragging) return;
      e.stopPropagation();
      setDragging(false);
      document.body.style.cursor = "grab";
      // re-enable orbit controls
      setControlsEnabled(true);
      if (!groupRef.current) return;
      const snapped = snapToTile(groupRef.current.position);
      if (snapped) {
        placeAtTile(snapped);
        addLog(`Moved ${piece.kind} to ${snapped.name}`);
      }
    },
    [dragging, snapToTile, placeAtTile, addLog, piece.kind, setControlsEnabled],
  );

  return (
    <group
      ref={groupRef}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        document.body.style.cursor = "grab";
      }}
      onPointerOut={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        document.body.style.cursor = "default";
      }}
    >
      <primitive object={instance} />
    </group>
  );
}

