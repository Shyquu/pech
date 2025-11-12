import { OrbitControls } from "@react-three/drei";
import { useGameStore } from "@/store/useGameStore";

export function Controls() {
  const target = useGameStore((state) => state.controlsTarget);
  const { min, max } = useGameStore((state) => state.controlsLimits);
  const enabled = useGameStore((state) => state.controlsEnabled);

  return (
    <OrbitControls
      makeDefault
      enableDamping
      dampingFactor={0.1}
      enablePan={false}
      target={target}
      minDistance={min}
      maxDistance={max}
      enabled={enabled}
    />
  );
}

