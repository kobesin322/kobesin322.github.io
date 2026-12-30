import { useMemo } from "react";
import {
  AdditiveBlending,
  CatmullRomCurve3,
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { glowIntensity } from "../lib/color";
import { skipRaycast } from "../lib/skipRaycast";
import { GlowSprite } from "./GlowSprite";
import { getBrushedMetalMap, getVernierRingTexture } from "./pbrTextures";

type Props = {
  color: string;
  luminosity: number;
  active: boolean;
  lit?: boolean;
};

let sharedPlinthLathe: LatheGeometry | null = null;
let sharedBevelBarGeo: ExtrudeGeometry | null = null;
let sharedMiniEmaTube: TubeGeometry | null = null;

/** Unit 1×1×1 centered beveled rounded-square prism for crisp specular candlestick edges. */
export function getBeveledPrismGeometry(): ExtrudeGeometry {
  if (sharedBevelBarGeo) return sharedBevelBarGeo;
  const hw = 0.44;
  const r = 0.1;
  const s = new Shape();
  s.moveTo(-hw + r, -hw);
  s.lineTo(hw - r, -hw);
  s.quadraticCurveTo(hw, -hw, hw, -hw + r);
  s.lineTo(hw, hw - r);
  s.quadraticCurveTo(hw, hw, hw - r, hw);
  s.lineTo(-hw + r, hw);
  s.quadraticCurveTo(-hw, hw, -hw, hw - r);
  s.lineTo(-hw, -hw + r);
  s.quadraticCurveTo(-hw, -hw, -hw + r, -hw);

  const geo = new ExtrudeGeometry(s, {
    depth: 0.92,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.46, 0);
  sharedBevelBarGeo = geo;
  return geo;
}

function getTradingCraftGeos() {
  if (!sharedPlinthLathe) {
    const pts = [
      new Vector2(0.0, -0.135),
      new Vector2(0.295, -0.135),
      new Vector2(0.28, -0.092),
      new Vector2(0.255, -0.082),
      new Vector2(0.255, -0.064),
      new Vector2(0.232, -0.056),
      new Vector2(0.0, -0.056),
    ];
    sharedPlinthLathe = new LatheGeometry(pts, 36);
  }
  if (!sharedMiniEmaTube) {
    const curve = new CatmullRomCurve3([
      new Vector3(-0.145, -0.01, 0.03),
      new Vector3(-0.048, 0.025, 0.05),
      new Vector3(0.048, 0.075, 0.03),
      new Vector3(0.145, 0.165, 0.01),
    ]);
    sharedMiniEmaTube = new TubeGeometry(curve, 24, 0.0085, 6, false);
  }
  return {
    plinthLathe: sharedPlinthLathe,
    barGeo: getBeveledPrismGeometry(),
    emaTube: sharedMiniEmaTube,
  };
}

const MINI_CANDLES = [
  { x: -0.135, z: -0.02, wickY: 0.015, wickH: 0.25, bodyY: 0.0, bodyH: 0.13, gain: false },
  { x: -0.045, z: 0.03, wickY: 0.035, wickH: 0.23, bodyY: 0.04, bodyH: 0.095, gain: true },
  { x: 0.045, z: -0.015, wickY: 0.075, wickH: 0.25, bodyY: 0.065, bodyH: 0.115, gain: false },
  { x: 0.135, z: 0.015, wickY: 0.145, wickH: 0.34, bodyY: 0.155, bodyH: 0.215, gain: true },
] as const;

/**
 * CAD-grade trading console miniature for the constellation:
 * Lathe-turned stepped titanium & obsidian plinth, vernier tick collar,
 * 4 beveled physical-clearcoat OHLC candlesticks, 3D EMA spline, and R:R level ring.
 */
export function TradingCraft({ color, luminosity, active, lit = false }: Props) {
  const emit = glowIntensity(luminosity, active) * 0.28;
  const { plinthLathe, barGeo, emaTube } = useMemo(() => getTradingCraftGeos(), []);
  const brushedMap = useMemo(() => getBrushedMetalMap(), []);
  const vernierTex = useMemo(() => getVernierRingTexture(), []);

  return (
    <group>
      {/* Lathe-turned stepped titanium & obsidian plinth */}
      <mesh geometry={plinthLathe} raycast={skipRaycast}>
        <meshPhysicalMaterial
          color="#0e1826"
          metalness={0.86}
          roughness={0.2}
          roughnessMap={brushedMap}
          clearcoat={0.55}
          clearcoatRoughness={0.14}
        />
      </mesh>

      {/* Vernier calibrated degree collar */}
      <mesh position={[0, -0.074, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.257, 0.257, 0.016, 36, 1, true]} />
        <meshStandardMaterial map={vernierTex} metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Luminous chamfer accent ring */}
      <mesh position={[0, -0.056, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[0.242, 0.0075, 10, 36]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emit * 1.4}
          metalness={0.75}
          roughness={0.18}
          toneMapped={false}
        />
      </mesh>

      {/* 4 beveled clearcoated OHLC candlesticks with metallic wicks */}
      {MINI_CANDLES.map((c, idx) => {
        const cCol = c.gain ? "#2ad894" : "#f25568";
        const wCol = c.gain ? "#a8f8d8" : "#ffb8c2";
        return (
          <group key={idx} position={[c.x, 0, c.z]}>
            <mesh position={[0, c.wickY, 0]} raycast={skipRaycast}>
              <cylinderGeometry args={[0.0075, 0.0075, c.wickH, 8]} />
              <meshStandardMaterial
                color={wCol}
                emissive={cCol}
                emissiveIntensity={0.35}
                metalness={0.78}
                roughness={0.2}
              />
            </mesh>
            <mesh
              geometry={barGeo}
              position={[0, c.bodyY, 0]}
              scale={[0.064, c.bodyH, 0.064]}
              raycast={skipRaycast}
            >
              <meshPhysicalMaterial
                color={cCol}
                emissive={cCol}
                emissiveIntensity={c.gain ? 0.38 : 0.3}
                metalness={0.28}
                roughness={0.14}
                clearcoat={0.85}
                clearcoatRoughness={0.08}
              />
            </mesh>
          </group>
        );
      })}

      {/* Smooth 3D EMA spline ribbon */}
      <mesh geometry={emaTube} raycast={skipRaycast}>
        <meshBasicMaterial
          color="#78beff"
          transparent
          opacity={0.88}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Floating Risk/Reward entry plane ring + level handle bead */}
      <mesh position={[0, 0.075, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[0.235, 0.008, 10, 36]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={active ? 1.2 : 0.72}
          metalness={0.65}
          roughness={0.18}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0.235, 0.075, 0]} raycast={skipRaycast}>
        <sphereGeometry args={[0.022, 10, 10]} />
        <meshBasicMaterial color="#ffd2a6" toneMapped={false} />
      </mesh>

      {lit && (
        <>
          <pointLight position={[0.5, 0.55, 0.7]} intensity={0.98} distance={2.3} color="#fff2e0" />
          <pointLight position={[-0.45, 0.25, -0.35]} intensity={0.44} distance={1.8} color="#6bb2ff" />
        </>
      )}
      <GlowSprite
        color={color}
        scale={(active ? 1.35 : 0.9) * (0.7 + luminosity * 0.45)}
        opacity={0.22 + luminosity * 0.2}
      />
    </group>
  );
}
