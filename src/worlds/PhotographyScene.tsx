import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CameraControls, Environment, Html, Lightformer, Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type CameraControlsImpl from "camera-controls";
import { skipRaycast } from "../lib/skipRaycast";
import { CameraCraft } from "../scene/CameraCraft";
import {
  getBrushedMetalMap,
  getContactShadowTexture,
  getVernierRingTexture,
} from "../scene/pbrTextures";
import {
  ApertureControl,
  fStopToIris,
  HangingPrint,
  PRINTS,
} from "./PhotographyStudio";
import { lockOrbit } from "./useYDrag";

function FitCamera() {
  const camera = useThree((state) => state.camera);

  useLayoutEffect(() => {
    camera.near = 0.12;
    camera.far = 26;
    camera.updateProjectionMatrix();
    return () => {
      camera.near = 0.1;
      camera.far = 80;
      camera.updateProjectionMatrix();
    };
  }, [camera]);

  return null;
}

function StudioCamera({ reduceMotion }: { reduceMotion: boolean }) {
  const controls = useRef<CameraControlsImpl>(null);
  const idle = useRef(true);

  useLayoutEffect(() => {
    const rig = controls.current;
    if (!rig) return;
    void rig.setLookAt(2.55, 1.55, 3.35, 0.12, 1.02, 0.18, false);
    const stopIdle = () => {
      idle.current = false;
    };
    rig.addEventListener("controlstart", stopIdle);
    const timer = window.setTimeout(stopIdle, 1800);
    return () => {
      rig.removeEventListener("controlstart", stopIdle);
      window.clearTimeout(timer);
    };
  }, []);

  useFrame((_, delta) => {
    const rig = controls.current;
    if (!rig || reduceMotion || !idle.current) return;
    rig.azimuthAngle += delta * 0.08;
  });

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={2.2}
      maxDistance={10}
      minPolarAngle={0.36}
      maxPolarAngle={Math.PI / 2.08}
      smoothTime={0.42}
      draggingSmoothTime={0.18}
    />
  );
}

/** Zero-FBO soft grounding ambient occlusion decal. */
function ContactDisc({
  position,
  radius,
  opacity = 0.65,
}: {
  position: [number, number, number];
  radius: number;
  opacity?: number;
}) {
  const shadowTex = useMemo(() => getContactShadowTexture(), []);
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} raycast={skipRaycast}>
      <planeGeometry args={[radius * 2, radius * 2]} />
      <meshBasicMaterial map={shadowTex} transparent opacity={opacity} depthWrite={false} />
    </mesh>
  );
}

/** Authentic darkroom condenser enlarger + baseboard masking easel + safelight developing tray. */
function Enlarger() {
  return (
    <group position={[-3.6, 0, -2.5]} rotation={[0, 0.45, 0]}>
      <ContactDisc position={[0.25, 0.004, 0.12]} radius={1.35} opacity={0.7} />

      {/* Laminated darkroom baseboard */}
      <mesh position={[0, 0.05, 0.1]} raycast={skipRaycast}>
        <boxGeometry args={[1.25, 0.08, 1.08]} />
        <meshStandardMaterial color="#1f1412" metalness={0.32} roughness={0.55} />
      </mesh>
      {/* 4-blade brass paper masking easel on baseboard */}
      <mesh position={[0, 0.1, 0.22]} raycast={skipRaycast}>
        <boxGeometry args={[0.66, 0.025, 0.52]} />
        <meshStandardMaterial color="#c99e48" metalness={0.82} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.116, 0.22]} rotation={[-Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <planeGeometry args={[0.56, 0.42]} />
        <meshStandardMaterial color="#efe6d8" emissive="#ff9a62" emissiveIntensity={0.26} roughness={0.42} />
      </mesh>

      {/* Angled chrome girder column + focus friction handwheel + carriage bracket */}
      <mesh position={[0, 1.12, -0.26]} rotation={[0.08, 0, 0]} raycast={skipRaycast}>
        <boxGeometry args={[0.085, 2.15, 0.075]} />
        <meshStandardMaterial color="#857e7a" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.62, -0.02]} raycast={skipRaycast}>
        <boxGeometry args={[0.16, 0.12, 0.46]} />
        <meshStandardMaterial color="#2a1d1a" metalness={0.68} roughness={0.32} />
      </mesh>
      <mesh position={[0.13, 1.62, -0.06]} rotation={[0, 0, Math.PI / 2]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.075, 0.075, 0.03, 18]} />
        <meshStandardMaterial color="#c8c2bc" metalness={0.88} roughness={0.22} />
      </mesh>

      {/* Finned condenser lamp house + domed cap + warm negative-carrier light seam */}
      <mesh position={[0, 1.98, 0.2]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.22, 0.26, 0.42, 28]} />
        <meshStandardMaterial color="#261a18" metalness={0.66} roughness={0.32} />
      </mesh>
      <mesh position={[0, 2.19, 0.2]} scale={[1, 0.5, 1]} raycast={skipRaycast}>
        <sphereGeometry args={[0.22, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#2c1e1b" metalness={0.7} roughness={0.28} />
      </mesh>
      <mesh position={[0, 1.74, 0.2]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.255, 0.255, 0.028, 24]} />
        <meshStandardMaterial color="#ff8e52" emissive="#ff6a32" emissiveIntensity={1.25} toneMapped={false} />
      </mesh>

      {/* Accordion bellows + enlarging lens barrel */}
      {[0, 1, 2, 3].map((idx) => (
        <mesh key={idx} position={[0, 1.66 - idx * 0.065, 0.2]} raycast={skipRaycast}>
          <boxGeometry args={[0.32 - idx * 0.035, 0.048, 0.32 - idx * 0.035]} />
          <meshStandardMaterial color="#171110" roughness={0.78} metalness={0.15} />
        </mesh>
      ))}
      <mesh position={[0, 1.35, 0.2]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.065, 0.055, 0.11, 18]} />
        <meshStandardMaterial color="#22252a" metalness={0.88} roughness={0.2} />
      </mesh>

      {/* Adjacent glossy chemical developer tray with liquid meniscus reflection */}
      <group position={[1.05, 0.045, 0.18]} rotation={[0, -0.18, 0]}>
        <mesh raycast={skipRaycast}>
          <boxGeometry args={[0.62, 0.07, 0.48]} />
          <meshStandardMaterial color="#2b1616" roughness={0.38} metalness={0.22} />
        </mesh>
        <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={skipRaycast}>
          <planeGeometry args={[0.54, 0.4]} />
          <meshPhysicalMaterial
            color="#3b1218"
            metalness={0.25}
            roughness={0.04}
            clearcoat={1}
            clearcoatRoughness={0.03}
          />
        </mesh>
      </group>

      <pointLight position={[0, 1.3, 0.22]} intensity={0.58} distance={2.9} color="#ff723c" />
    </group>
  );
}

/** Multi-tiered darkroom turntable pedestal with engraved vernier degree ring & contact AO. */
function DarkroomStage() {
  const brushedMap = useMemo(() => getBrushedMetalMap(), []);
  const vernierTex = useMemo(() => getVernierRingTexture(), []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <circleGeometry args={[7.2, 48]} />
        <meshStandardMaterial color="#150a0a" roughness={0.86} metalness={0.14} />
      </mesh>

      {/* Soft contact shadow beneath center pedestal & aperture rail */}
      <ContactDisc position={[0, 0.004, 0]} radius={1.65} opacity={0.82} />
      <ContactDisc position={[1.95, 0.004, 0.35]} radius={0.48} opacity={0.7} />

      {/* Outer crimson safelight perimeter ring & subtle exposure rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} raycast={skipRaycast}>
        <ringGeometry args={[5.15, 5.34, 64]} />
        <meshStandardMaterial
          color="#c41e3a"
          emissive="#c41e3a"
          emissiveIntensity={0.45}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} raycast={skipRaycast}>
        <ringGeometry args={[2.35, 2.375, 64]} />
        <meshBasicMaterial color="#7a352c" transparent opacity={0.32} />
      </mesh>

      {/* Lower dark-walnut & anodized-bronze plinth */}
      <mesh position={[0, 0.14, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.88, 0.98, 0.28, 48]} />
        <meshPhysicalMaterial
          color="#211411"
          metalness={0.62}
          roughness={0.28}
          roughnessMap={brushedMap}
          clearcoat={0.24}
        />
      </mesh>

      {/* Engraved brass degree band around pedestal */}
      <mesh position={[0, 0.275, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.885, 0.885, 0.032, 48, 1, true]} />
        <meshStandardMaterial map={vernierTex} metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Upper machined gunmetal camera dais + brass bezel + top camera contact shadow */}
      <mesh position={[0, 0.4, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.64, 0.72, 0.26, 48]} />
        <meshPhysicalMaterial
          color="#2c1e1a"
          metalness={0.78}
          roughness={0.22}
          roughnessMap={brushedMap}
          clearcoat={0.2}
        />
      </mesh>
      <mesh position={[0, 0.532, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[0.635, 0.012, 10, 48]} />
        <meshStandardMaterial
          color="#d4a024"
          emissive="#b87a14"
          emissiveIntensity={0.35}
          metalness={0.9}
          roughness={0.16}
        />
      </mesh>
      <ContactDisc position={[0, 0.533, 0]} radius={0.58} opacity={0.55} />
    </group>
  );
}

type Props = {
  reduceMotion: boolean;
  onOpenGallery: () => void;
};

function StudioHeroCamera({
  iris,
  onOpenGallery,
}: {
  iris: number;
  onOpenGallery: () => void;
}) {
  const { controls } = useThree();
  const [hovered, setHovered] = useState(false);
  const down = useRef({ x: 0, y: 0 });

  const tryOpen = (event: { stopPropagation: () => void; clientX: number; clientY: number }) => {
    event.stopPropagation();
    const dx = event.clientX - down.current.x;
    const dy = event.clientY - down.current.y;
    if (dx * dx + dy * dy > 36) return;
    lockOrbit(controls, true);
    document.body.style.cursor = "auto";
    onOpenGallery();
  };

  return (
    <group
      position={[0, 1.06, 0]}
      rotation={[0, -0.55, 0]}
      scale={2.55}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        lockOrbit(controls, false);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        lockOrbit(controls, true);
        document.body.style.cursor = "auto";
      }}
      onPointerDown={(event) => {
        event.stopPropagation();
        lockOrbit(controls, false);
        down.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerUp={tryOpen}
    >
      <CameraCraft
        color="#d8c2a4"
        luminosity={0.7}
        active
        lit
        glow={false}
        detail="studio"
        iris={iris}
        pickable
      />
      <mesh>
        <sphereGeometry args={[0.62, 16, 12]} />
        <meshBasicMaterial transparent opacity={0.001} depthWrite={false} />
      </mesh>
      <Html
        position={[0, 0.04, 0.2]}
        center
        zIndexRange={[25, 8]}
      >
        <button type="button" className="camera-hit" aria-label="Open print gallery" onClick={onOpenGallery} />
      </Html>
      <Html
        position={[0, -0.22, 0.28]}
        center
        pointerEvents="none"
        occlude={false}
        zIndexRange={[40, 10]}
      >
        <button
          type="button"
          className={`iris-chip${hovered ? " is-hot" : ""}`}
          style={{ pointerEvents: "auto" }}
          onClick={onOpenGallery}
        >
          Print gallery ↗
        </button>
      </Html>
    </group>
  );
}

export function PhotographyScene({ reduceMotion, onOpenGallery }: Props) {
  const [fStop, setFStop] = useState(2.8);
  const [printId, setPrintId] = useState<string | null>(null);
  const iris = fStopToIris(fStop);
  const exposure = (2.8 / fStop) * (2.8 / fStop);

  const onPrint = useCallback((id: string) => {
    setPrintId((prev) => (prev === id ? null : id));
  }, []);

  return (
    <>
      <color attach="background" args={["#12080a"]} />
      <fog attach="fog" args={["#12080a", 7.5, 21]} />

      {/* Zero-download 64px darkroom studio reflection cubemap (baked once on mount) */}
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2.1} position={[2, 6, 4]} scale={[8, 3, 1]} color="#fff0dc" />
        <Lightformer form="rect" intensity={1.35} position={[-5, 3, 2]} scale={[5, 4, 1]} color="#9bb8e8" />
        <Lightformer form="rect" intensity={1.4} position={[5, 2.5, -3]} scale={[6, 3, 1]} color="#e0324c" />
        <Lightformer form="ring" intensity={0.95} position={[0, 5, -4]} scale={5} color="#ffb478" />
      </Environment>

      <ambientLight intensity={0.18} />
      <hemisphereLight args={["#d87252", "#12080a", 0.36]} />
      <directionalLight position={[3.2, 5.2, 3.8]} intensity={1.25} color="#fff2e0" />
      <pointLight position={[1.4, 2.6, 2.2]} intensity={1.35} distance={6.5} color="#ffe0c0" />
      <pointLight position={[-1.8, 2.4, 1.4]} intensity={0.6} distance={6} color="#8aa4d0" />
      <pointLight position={[0.4, 3.0, -1.4]} intensity={0.65} distance={7.5} color="#ff4a32" />

      <DarkroomStage />
      <StudioHeroCamera iris={iris} onOpenGallery={onOpenGallery} />

      <Text
        position={[0, 2.34, 0.15]}
        fontSize={0.2}
        color="#f5e8dc"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.08}
        outlineWidth={0.008}
        outlineColor="#12080a"
        raycast={skipRaycast}
      >
        OPEN THE FRAME
      </Text>
      <Text
        position={[0, 2.12, 0.15]}
        fontSize={0.08}
        color="#e04860"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.06}
        outlineWidth={0.005}
        outlineColor="#12080a"
        raycast={skipRaycast}
      >
        CLICK THE CAMERA FOR PRINTS · DRAG THE APERTURE · ORBIT
      </Text>

      <ApertureControl fStop={fStop} y0={0.54} y1={1.82} position={[1.82, 0, 0.42]} onChange={setFStop} />
      {PRINTS.map((spec) => (
        <HangingPrint
          key={spec.id}
          spec={spec}
          selected={printId === spec.id}
          exposure={exposure}
          onSelect={onPrint}
        />
      ))}
      <Enlarger />
      <FitCamera />
      <StudioCamera reduceMotion={reduceMotion} />
    </>
  );
}
