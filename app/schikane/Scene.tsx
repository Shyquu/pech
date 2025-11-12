"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Mesh, Material } from "three";
import { useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import { useGameStore } from "@/store/useGameStore";
import type { BoardTile } from "@/store/useGameStore";
import { DraggablePiece } from "@/components/three/DraggablePiece";

const MODEL_PATH = "/models/board.glb";
const PLAYER_PATH = "/models/player_figure.glb";
const BARRICADE_PATH = "/models/barricade.glb";

const capitalize = (value: string) =>
  value ? value[0].toUpperCase() + value.slice(1).toLowerCase() : value;

const extractObjectName = (object: THREE.Object3D): string => {
  const userData = object.userData as Record<string, unknown> | undefined;
  const candidates = [
    typeof userData?.name === "string" ? userData.name : undefined,
    typeof userData?.Name === "string" ? userData.Name : undefined,
    typeof userData?.originalName === "string" ? userData.originalName : undefined,
    typeof userData?.OriginalName === "string" ? userData.OriginalName : undefined,
  ];

  for (const candidate of candidates) {
    if (candidate && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }

  return object.name ?? "";
};

const normalizeTileName = (rawName: string): string => {
  if (!rawName) return rawName;
  const replaced = rawName.replace(/_/g, ".");

  const spawnMatch = replaced.match(/^Spawn\.?([A-Za-z]+)\.?([TB])\.?([LMR])$/i);
  if (spawnMatch) {
    const [, color, tb, position] = spawnMatch;
    return `Spawn.${capitalize(color)}.${tb.toUpperCase()}.${position.toUpperCase()}`;
  }

  const compactSpawnMatch = replaced.match(/^Spawn([A-Za-z]+)([TB])([LMR])$/i);
  if (compactSpawnMatch) {
    const [, color, tb, position] = compactSpawnMatch;
    return `Spawn.${capitalize(color)}.${tb.toUpperCase()}.${position.toUpperCase()}`;
  }

  const rowWithDots = replaced.match(/^Row\.(\d+)\.(\d+)$/i);
  if (rowWithDots) {
    const [, row, col] = rowWithDots;
    return `Row.${parseInt(row, 10)}.${parseInt(col, 10)}`;
  }

  const compactRowMatch = replaced.match(/^Row(\d+)$/i);
  if (compactRowMatch) {
    const [, digits] = compactRowMatch;
    if (digits.length >= 2) {
      // assume equal split where possible, fallback to last digit as column
      let rowDigits: string;
      let colDigits: string;
      if (digits.length % 2 === 0) {
        const half = digits.length / 2;
        rowDigits = digits.slice(0, half);
        colDigits = digits.slice(half);
      } else {
        rowDigits = digits.slice(0, digits.length - 1);
        colDigits = digits.slice(-1);
      }
      if (rowDigits && colDigits) {
        return `Row.${parseInt(rowDigits, 10)}.${parseInt(colDigits, 10)}`;
      }
    }
  }

  const rowMixedMatch = replaced.match(/^Row(\d+)\.(\d+)$/i);
  if (rowMixedMatch) {
    const [, row, col] = rowMixedMatch;
    return `Row.${parseInt(row, 10)}.${parseInt(col, 10)}`;
  }

  return replaced;
};

useGLTF.preload(MODEL_PATH);
useGLTF.preload(PLAYER_PATH);
useGLTF.preload(BARRICADE_PATH);

export function Scene() {
  const selectedPiece = useGameStore((state) => state.selectedPiece);
  const addLog = useGameStore((state) => state.addLog);
  const camera = useThree((s) => s.camera);
  const setTiles = useGameStore((s) => s.setTiles);
  const pieces = useGameStore((s) => s.pieces);
  const spawnPiece = useGameStore((s) => s.spawnPiece);
  const setControlsConfig = useGameStore((s) => s.setControlsConfig);

  const axesHelper = useMemo(() => {
    const axes = new THREE.AxesHelper(2);
    axes.renderOrder = 1;
    return axes;
  }, []);

  const { scene: boardScene } = useGLTF(MODEL_PATH);
  const { scene: playerScene } = useGLTF(PLAYER_PATH);
  const { scene: barricadeScene } = useGLTF(BARRICADE_PATH);

  const board = useMemo(() => {
    const clone = boardScene.clone(true);
    clone.name = boardScene.name || "Board";

    // Scale the board 10x
    clone.scale.setScalar(10);

    clone.traverse((child) => {
      const candidate = child as Mesh;
      if (candidate.isMesh) {
        candidate.castShadow = true;
        candidate.receiveShadow = true;
        const material = candidate.material as Material | Material[];
        if (Array.isArray(material)) {
          candidate.material = material.map((mat) => mat.clone());
        } else if (material) {
          candidate.material = material.clone();
        }
      }
    });

    return clone;
  }, [boardScene]);

  // Extract tiles once board is ready
  const tiles = useMemo<BoardTile[]>(() => {
    const out: BoardTile[] = [];
    // force matrices up-to-date
    board.updateMatrixWorld(true);

    board.traverse((child) => {
      // Only consider Mesh-like objects with a recognizable naming scheme
      const rawName = extractObjectName(child);
      const normalizedName = normalizeTileName(rawName);
      const isRow = /^Row\.\d+\.\d+$/i.test(normalizedName);
      const isSpawn = /^Spawn\.[^.]+\.[TB]\.[LMR]$/i.test(normalizedName);
      // @ts-expect-error Three objects share common base
      if ((child.isMesh || child.isObject3D) && (isRow || isSpawn)) {
        const wp = new THREE.Vector3();
        child.updateWorldMatrix(true, false);
        child.getWorldPosition(wp);
        out.push({
          name: normalizedName || rawName,
          rawName: rawName || normalizedName,
          position: [wp.x, wp.y, wp.z],
        });
      }
    });
    // publish to store for external UI/debug
    setTiles(out);
    return out;
  }, [board, setTiles]);

  // spawn tiles
  const spawnTiles = useMemo(
    () => tiles.filter((t) => /^Spawn\.[^.]+\.[TB]\.[LMR]$/i.test(t.name)),
    [tiles],
  );
  const tileMap = useMemo(() => {
    const map = new Map<string, typeof tiles[number]>();
    tiles.forEach((t) => map.set(t.name, t));
    return map;
  }, [tiles]);

  // initialize player pieces on spawn tiles (only once)
  useEffect(() => {
    if (!spawnTiles.length) return;
    if (Object.keys(pieces).length > 0) return;
    spawnTiles.forEach((tile) => {
      spawnPiece("player", tile.name);
    });
  }, [spawnTiles, spawnPiece, pieces]);

  useEffect(() => {
    // Compute bounding sphere after scaling for framing
    const bbox = new THREE.Box3().setFromObject(board);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    bbox.getCenter(center);
    bbox.getSize(size);
    const radius = Math.max(size.x, size.y, size.z) * 0.5 || 1;

    setControlsConfig({
      target: center.toArray() as [number, number, number],
      min: Math.max(0.1, radius * 0.8),
      max: radius * 3,
    });

    // Place camera at a good vantage point around the board
    if (camera) {
      const dir = new THREE.Vector3(1, 1, 1).normalize();
      camera.position.copy(center.clone().add(dir.multiplyScalar(radius * 2)));
      camera.lookAt(center);
    }

    addLog(
      `Loaded board.glb x10, center=${center
        .toArray()
        .map((n) => n.toFixed(2))
        .join(",")} radius=${radius.toFixed(2)}`,
    );
  }, [addLog, board, camera, setControlsConfig]);

  const pieceEntries = useMemo(() => Object.values(pieces), [pieces]);

  return (
    <group userData={{ selectedPiece }}>
      <gridHelper args={[20, 20, "#2a2a2a", "#1f1f1f"]} />
      <primitive object={axesHelper} />
      <primitive object={board} />
      {pieceEntries.map((piece) => {
        const tile = tileMap.get(piece.tileName);
        if (!tile) return null;
        const model = piece.kind === "player" ? playerScene : barricadeScene;
        return (
          <DraggablePiece
            key={piece.id}
            piece={piece}
            model={model}
            tiles={tiles}
          />
        );
      })}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial
          color="#151515"
          roughness={0.85}
          metalness={0.05}
        />
      </mesh>
    </group>
  );
}

