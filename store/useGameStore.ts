"use client";

import { create } from "zustand";

export interface SceneNode {
  uuid: string;
  name: string;
  type: string;
  children?: SceneNode[];
}

export interface ConsoleEntry {
  id: string;
  message: string;
  timestamp: string;
}

export interface BoardTile {
  name: string; // normalized e.g. Row.0.1
  rawName: string; // original name from model
  position: [number, number, number]; // world position (x, y, z)
}

export interface PieceState {
  id: string;
  kind: "player" | "barricade";
  tileName: string; // snapped tile name
  position: [number, number, number]; // world position (x, y, z)
}

interface GameState {
  selectedPiece: string | null;
  sceneGraph: SceneNode[];
  logs: ConsoleEntry[];
  tiles: BoardTile[];
  pieces: Record<string, PieceState>;
  lastTouchedTile?: string;
  controlsTarget: [number, number, number];
  controlsLimits: { min: number; max: number };
  controlsEnabled: boolean;
  setSelectedPiece: (piece: string | null) => void;
  setSceneGraph: (nodes: SceneNode[]) => void;
  addLog: (message: string) => void;
  clearLogs: () => void;
  setTiles: (tiles: BoardTile[]) => void;
  upsertPiece: (piece: PieceState) => void;
  removePiece: (id: string) => void;
  spawnPiece: (kind: PieceState["kind"], tileName: string) => void;
  setLastTouchedTile: (tileName?: string) => void;
  setControlsConfig: (config: {
    target: [number, number, number];
    min: number;
    max: number;
  }) => void;
  setControlsEnabled: (enabled: boolean) => void;
}

const createLogEntry = (message: string): ConsoleEntry => ({
  id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
  message,
  timestamp: new Date().toLocaleTimeString(),
});

export const useGameStore = create<GameState>((set) => ({
  selectedPiece: null,
  sceneGraph: [],
  logs: [],
  tiles: [],
  pieces: {},
  controlsTarget: [0, 0, 0],
  controlsLimits: { min: 2, max: 20 },
  controlsEnabled: true,
  setSelectedPiece: (piece) => set({ selectedPiece: piece }),
  setSceneGraph: (nodes) => set({ sceneGraph: nodes }),
  addLog: (message) =>
    set((state) => {
      const lastMessage = state.logs.at(-1)?.message;
      if (lastMessage === message) {
        return state;
      }
      return { logs: [...state.logs, createLogEntry(message)] };
    }),
  clearLogs: () => set({ logs: [] }),
  setTiles: (tiles) => set({ tiles }),
  upsertPiece: (piece) =>
    set((state) => ({
      pieces: {
        ...state.pieces,
        [piece.id]: piece,
      },
    })),
  removePiece: (id) =>
    set((state) => {
      if (!(id in state.pieces)) return state;
      const next = { ...state.pieces };
      delete next[id];
      return { pieces: next };
    }),
  spawnPiece: (kind, tileName) =>
    set((state) => {
      const tile = state.tiles.find(
        (t) => t.name === tileName || t.rawName === tileName,
      );
      if (!tile) {
        return state;
      }
      const yOffset = kind === "player" ? 0.8 : 0.6;
      const id = `${kind}-${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
      const position: [number, number, number] = [
        tile.position[0],
        tile.position[1] + yOffset,
        tile.position[2],
      ];
      const entry = createLogEntry(`Spawned ${kind} on ${tile.name}`);
      return {
        pieces: {
          ...state.pieces,
          [id]: { id, kind, tileName: tile.name, position },
        },
        lastTouchedTile: tile.name,
        logs:
          state.logs.at(-1)?.message === entry.message
            ? state.logs
            : [...state.logs, entry],
      };
    }),
  setLastTouchedTile: (tileName) => set({ lastTouchedTile: tileName }),
  setControlsConfig: (config) =>
    set({
      controlsTarget: config.target,
      controlsLimits: { min: config.min, max: config.max },
    }),
  setControlsEnabled: (enabled) => set({ controlsEnabled: enabled }),
}));

