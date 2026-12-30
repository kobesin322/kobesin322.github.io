import { Environment, Lightformer, Stars } from "@react-three/drei";
import { useMemo } from "react";
import { AdditiveBlending, Color } from "three";
import type { SceneLod } from "../lib/sceneLod";
import { skipRaycast } from "../lib/skipRaycast";
import { getGlowTexture } from "./textures";

const DUST_PALETTE = [
  new Color("#6b8cff"),
  new Color("#9fc0ff"),
  new Color("#ffd98e"),
  new Color("#6ee7c8"),
];

function GalaxyDust({ count }: { count: number }) {
  const glowMap = useMemo(() => getGlowTexture(), []);
  const { positions, colors } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      const r = 5.5 + Math.random() * 19;
      const theta = Math.random() * Math.PI * 2;
      const armOffset = Math.sin(theta * 2 + r * 0.22) * 0.85;
      const y = (Math.random() - 0.5) * 5.6 + armOffset * 0.35;
      pos[i * 3] = Math.cos(theta) * r;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = Math.sin(theta) * r * 0.74;

      const swatch = DUST_PALETTE[i % DUST_PALETTE.length];
      const dim = 0.65 + Math.random() * 0.35;
      col[i * 3] = swatch.r * dim;
      col[i * 3 + 1] = swatch.g * dim;
      col[i * 3 + 2] = swatch.b * dim;
    }
    return { positions: pos, colors: col };
  }, [count]);

  return (
    <points frustumCulled raycast={skipRaycast}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.16}
        map={glowMap}
        vertexColors
        transparent
        opacity={0.58}
        sizeAttenuation
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </points>
  );
}

/** Single-frame 64px procedural reflection map — zero downloads, zero ongoing GPU cost. */
function ConstellationEnvironment() {
  return (
    <Environment resolution={64} frames={1}>
      <Lightformer form="rect" intensity={1.6} position={[6, 8, 6]} scale={[10, 4, 1]} color="#e6f0ff" />
      <Lightformer form="rect" intensity={1.1} position={[-7, 3, 4]} scale={[6, 4, 1]} color="#5f8dff" />
      <Lightformer form="rect" intensity={0.95} position={[4, -4, -5]} scale={[6, 3, 1]} color="#ffd27d" />
      <Lightformer form="ring" intensity={0.7} position={[0, 6, -6]} scale={7} color="#7ee0c2" />
    </Environment>
  );
}

type Props = {
  lod: SceneLod;
};

export function SpaceBackdrop({ lod }: Props) {
  if (lod === "dive") {
    return (
      <>
        <color attach="background" args={["#05070c"]} />
        <fog attach="fog" args={["#05070c", 8, 22]} />
        <ConstellationEnvironment />
        <ambientLight intensity={0.14} />
        <hemisphereLight args={["#9aa8c4", "#0a0c12", 0.24]} />
      </>
    );
  }

  const lean = lod === "focus";
  return (
    <>
      <color attach="background" args={["#05070c"]} />
      <fog attach="fog" args={["#05070c", lean ? 14 : 18, lean ? 36 : 48]} />
      <ConstellationEnvironment />
      <Stars
        radius={lean ? 42 : 56}
        depth={28}
        count={lean ? 500 : 900}
        factor={lean ? 1.7 : 2.1}
        saturation={0.15}
        fade
        speed={lean ? 0 : 0.18}
      />
      <GalaxyDust count={lean ? 240 : 460} />
      <ambientLight intensity={0.14} />
      <hemisphereLight args={["#a6b8dc", "#0a0c12", 0.26]} />
      <directionalLight position={[8, 10, 6]} intensity={0.65} color="#e4ecff" />
      <directionalLight position={[-6, -3, -5]} intensity={0.22} color="#6c92ff" />
    </>
  );
}
