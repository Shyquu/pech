"use client";

import { useMemo, useState } from "react";
import {
  useGameStore,
  type BoardTile,
  type SceneNode,
} from "@/store/useGameStore";

const formatTimestamp = (timestamp: string) => timestamp;

const sortTiles = (tiles: BoardTile[]) =>
  [...tiles].sort((a, b) => a.name.localeCompare(b.name));

function SceneNodeRow({
  name,
  type,
  depth,
}: {
  name: string;
  type: string;
  depth: number;
}) {
  return (
    <div
      className="flex items-center justify-between whitespace-nowrap rounded px-2 py-1 text-xs text-neutral-300"
      style={{ paddingLeft: depth * 12 + 8 }}
    >
      <span className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-neutral-500" />
        {name}
      </span>
      <span className="text-[10px] uppercase tracking-wide text-neutral-500">
        {type}
      </span>
    </div>
  );
}

function SceneTree({
  nodes,
  depth = 0,
}: {
  nodes: SceneNode[];
  depth?: number;
}) {
  return (
    <>
      {nodes.map((node) => (
        <div key={node.uuid}>
          <SceneNodeRow
            name={node.name || node.type}
            type={node.type}
            depth={depth}
          />
          {node.children && node.children.length > 0 ? (
            <SceneTree nodes={node.children} depth={depth + 1} />
          ) : null}
        </div>
      ))}
    </>
  );
}

export function SceneAnalyzer() {
  const sceneGraph = useGameStore((state) => state.sceneGraph);
  const logs = useGameStore((state) => state.logs);
  const clearLogs = useGameStore((state) => state.clearLogs);
  const tiles = useGameStore((state) => state.tiles);
  const pieces = useGameStore((state) => state.pieces);
  const spawnPiece = useGameStore((state) => state.spawnPiece);

  const sortedTiles = useMemo(() => sortTiles(tiles), [tiles]);
  const [selectedTile, setSelectedTile] = useState<string>("");
  const effectiveSelectedTile =
    selectedTile && sortedTiles.some((tile) => tile.name === selectedTile)
      ? selectedTile
      : sortedTiles[0]?.name ?? "";
  const pieceList = useMemo(() => Object.values(pieces), [pieces]);

  return (
    <aside className="flex w-full max-w-xs flex-col gap-4 rounded-xl border border-neutral-800 bg-neutral-950/80 p-4 backdrop-blur-sm">
      <header className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-neutral-100">Scene Analyzer</h2>
        <button
          type="button"
          onClick={clearLogs}
          className="text-xs font-medium text-neutral-400 transition-colors hover:text-neutral-200"
        >
          Clear Console
        </button>
      </header>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Outliner
        </h3>
        <div className="max-h-64 overflow-auto rounded-lg border border-neutral-900 bg-neutral-950/60">
          {sceneGraph.length > 0 ? (
            <SceneTree nodes={sceneGraph} />
          ) : (
            <p className="px-3 py-6 text-center text-xs text-neutral-600">
              Scene is empty.
            </p>
          )}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Spawn Pieces
        </h3>
        <div className="space-y-3 rounded-lg border border-neutral-900 bg-neutral-950/60 p-3">
          <label className="flex flex-col gap-1 text-xs text-neutral-400">
            Target Tile
            <select
              className="rounded border border-neutral-800 bg-neutral-900 px-2 py-1 text-xs text-neutral-100 focus:outline-none focus:ring-2 focus:ring-neutral-600"
              value={effectiveSelectedTile}
              onChange={(event) => setSelectedTile(event.target.value)}
            >
              {sortedTiles.map((tile) => (
                <option key={tile.name} value={tile.name}>
                  {tile.name}
                </option>
              ))}
            </select>
          </label>
          <div className="flex gap-2">
            <button
              type="button"
              className="flex-1 rounded bg-neutral-800 px-2 py-1 text-xs font-medium text-neutral-100 transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!effectiveSelectedTile}
              onClick={() =>
                effectiveSelectedTile && spawnPiece("player", effectiveSelectedTile)
              }
            >
              Spawn Player
            </button>
            <button
              type="button"
              className="flex-1 rounded bg-neutral-800 px-2 py-1 text-xs font-medium text-neutral-100 transition hover:bg-neutral-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={!effectiveSelectedTile}
              onClick={() =>
                effectiveSelectedTile && spawnPiece("barricade", effectiveSelectedTile)
              }
            >
              Spawn Barricade
            </button>
          </div>
          <div className="rounded border border-neutral-900 bg-neutral-950/40 p-2 text-xs text-neutral-400">
            <p className="mb-1 text-[11px] uppercase tracking-wide text-neutral-500">
              Active Pieces
            </p>
            {pieceList.length ? (
              <ul className="space-y-1">
                {pieceList.map((piece) => (
                  <li key={piece.id} className="flex justify-between font-mono">
                    <span>{piece.id}</span>
                    <span>{piece.tileName}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No pieces on board.</p>
            )}
          </div>
        </div>
      </section>

      <section className="flex-1">
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500">
          Console
        </h3>
        <div className="max-h-40 overflow-auto rounded-lg border border-neutral-900 bg-neutral-950/60">
          {logs.length > 0 ? (
            <ul className="space-y-1 p-3 text-xs text-neutral-300">
              {logs
                .slice()
                .reverse()
                .map((entry) => (
                  <li key={entry.id} className="space-y-0.5">
                    <p className="font-mono text-[10px] text-neutral-500">
                      {formatTimestamp(entry.timestamp)}
                    </p>
                    <p>{entry.message}</p>
                  </li>
                ))}
            </ul>
          ) : (
            <p className="px-3 py-6 text-center text-xs text-neutral-600">
              Console is clear.
            </p>
          )}
        </div>
      </section>
    </aside>
  );
}

