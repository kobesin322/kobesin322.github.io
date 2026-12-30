import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { DoubleSide, type Group } from "three";
import { glowIntensity } from "../lib/color";
import { skipRaycast } from "../lib/skipRaycast";
import { GlowSprite } from "./GlowSprite";
import { getBrushedMetalMap, getVernierRingTexture } from "./pbrTextures";

type Props = {
  color: string;
  luminosity: number;
  active: boolean;
  emitLight?: boolean;
};

const CARDINAL_ANGLES = [0, Math.PI / 2, Math.PI, Math.PI * 1.5];

/**
 * Precision armillary astrolabe core at the center of the constellation:
 * physical clearcoated geodesic gold crystal, incandescent inner kernel,
 * engraved vernier equatorial collar, and counter-rotating machined gimbals.
 */
export function HubCore({ color, luminosity, active, emitLight = false }: Props) {
  const outerGimbal = useRef<Group>(null);
  const innerGimbal = useRef<Group>(null);
  const coreMesh = useRef<Group>(null);
  const emit = glowIntensity(luminosity, active);
  const brushedMap = useMemo(() => getBrushedMetalMap(), []);
  const vernierTex = useMemo(() => getVernierRingTexture(), []);

  useFrame((_, delta) => {
    if (!emitLight) return;
    if (outerGimbal.current) {
      outerGimbal.current.rotation.y += delta * 0.18;
      outerGimbal.current.rotation.x += delta * 0.04;
    }
    if (innerGimbal.current) {
      innerGimbal.current.rotation.z -= delta * 0.22;
      innerGimbal.current.rotation.y -= delta * 0.09;
    }
    if (coreMesh.current) {
      coreMesh.current.rotation.y += delta * 0.12;
    }
  });

  return (
    <group>
      {/* Faceted physical clearcoated gold geodesic core + lattice cage */}
      <group ref={coreMesh}>
        <mesh raycast={skipRaycast}>
          <icosahedronGeometry args={[0.35, 1]} />
          <meshPhysicalMaterial
            color={color}
            emissive={color}
            emissiveIntensity={emit * 0.78}
            roughness={0.14}
            roughnessMap={brushedMap}
            metalness={0.85}
            clearcoat={0.75}
            clearcoatRoughness={0.1}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[0.4, 0.6, 0]} raycast={skipRaycast}>
          <dodecahedronGeometry args={[0.42, 0]} />
          <meshStandardMaterial
            color="#ffe9b0"
            emissive={color}
            emissiveIntensity={emit * 0.42}
            wireframe
            transparent
            opacity={0.48}
            toneMapped={false}
          />
        </mesh>
      </group>

      <mesh raycast={skipRaycast}>
        <sphereGeometry args={[0.21, 20, 20]} />
        <meshBasicMaterial color="#fff9e6" toneMapped={false} />
      </mesh>

      {/* Inner meridian gimbal ring + engraved vernier collar + cardinal jewels */}
      <group ref={innerGimbal} rotation={[Math.PI / 2.25, 0.22, 0.15]}>
        <mesh raycast={skipRaycast}>
          <torusGeometry args={[0.66, 0.016, 12, 56]} />
          <meshPhysicalMaterial
            color="#362a16"
            emissive={color}
            emissiveIntensity={emit * 0.6}
            metalness={0.9}
            roughness={0.16}
            clearcoat={0.4}
            toneMapped={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
          <cylinderGeometry args={[0.655, 0.655, 0.026, 48, 1, true]} />
          <meshStandardMaterial
            map={vernierTex}
            metalness={0.86}
            roughness={0.22}
            side={DoubleSide}
            transparent
            opacity={0.82}
          />
        </mesh>
        {CARDINAL_ANGLES.map((a) => (
          <mesh
            key={a}
            position={[Math.cos(a) * 0.66, Math.sin(a) * 0.66, 0]}
            raycast={skipRaycast}
          >
            <octahedronGeometry args={[0.036, 0]} />
            <meshBasicMaterial color="#fff4cc" toneMapped={false} />
          </mesh>
        ))}
      </group>

      {/* Outer astrolabe gimbal + fine orbital calibration halo */}
      <group ref={outerGimbal}>
        <mesh rotation={[0.42, 0.85, -0.28]} raycast={skipRaycast}>
          <torusGeometry args={[0.88, 0.012, 10, 64]} />
          <meshPhysicalMaterial
            color={color}
            emissive={color}
            emissiveIntensity={emit * 0.45}
            metalness={0.88}
            roughness={0.18}
            clearcoat={0.35}
            toneMapped={false}
          />
        </mesh>
        <mesh rotation={[1.28, -0.35, 0.5]} raycast={skipRaycast}>
          <torusGeometry args={[1.04, 0.0055, 8, 64]} />
          <meshBasicMaterial color={color} transparent opacity={active ? 0.5 : 0.3} />
        </mesh>
      </group>

      <GlowSprite color={color} scale={active ? 2.9 : 2.25} opacity={0.4 + luminosity * 0.18} />
      {emitLight && <pointLight color={color} intensity={active ? 2.3 : 1.3} distance={11} />}
    </group>
  );
}
