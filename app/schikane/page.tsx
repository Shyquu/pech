"use client";

import { Canvas } from "@react-three/fiber";
import { Suspense } from "react";
import { Environment } from "@react-three/drei";
import { Lights } from "@/components/three/Lights";
import { Controls } from "@/components/three/Controls";
import { SceneMonitor } from "@/components/three/SceneMonitor";
import { SceneAnalyzer } from "@/components/ui/SceneAnalyzer";
import { Scene } from "./Scene";
import { useGameStore } from "@/store/useGameStore";

export default function SchikanePage() {
  const lastTouchedTile = useGameStore((s) => s.lastTouchedTile);
  return (
    <section className="flex h-[calc(100vh-4.5rem)] flex-col gap-6 px-6 py-6 lg:flex-row">
      <div className="relative flex-1 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950/70 shadow-xl shadow-black/20">
        {lastTouchedTile ? (
          <div className="pointer-events-none absolute left-4 top-4 z-10 rounded bg-neutral-900/80 px-3 py-1.5 text-xs text-neutral-200 ring-1 ring-neutral-700/60">
            Last touched tile: <span className="font-mono">{lastTouchedTile}</span>
          </div>
        ) : null}
        <Canvas
          className="h-full w-full"
          camera={{ position: [4, 4, 4], fov: 45 }}
          shadows
        >
          <color attach="background" args={["#1a1a1a"]} />
          <Lights />
          <Suspense fallback={null}>
            <Scene />
            <Environment preset="studio" />
          </Suspense>
          <Controls />
          <SceneMonitor />
        </Canvas>
      </div>
      <SceneAnalyzer />
    </section>
  );
}

