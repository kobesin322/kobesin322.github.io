import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import { CameraControls, Environment, Html, Lightformer, Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type CameraControlsImpl from "camera-controls";
import { skipRaycast } from "../lib/skipRaycast";
import {
  getBrushedMetalMap,
  getContactShadowTexture,
  getVernierRingTexture,
} from "../scene/pbrTextures";
import { CandleField } from "./CandleField";
import { RiskRewardVolume } from "./RiskRewardVolume";
import { TradeControls3D } from "./TradeControls3D";
import { computeTrade, type TradeDraft } from "./tradeMath";

const initial: TradeDraft = {
  equity: 20000,
  riskPct: 0.5,
  entry: 184.2,
  stop: 181.8,
  target: 191.4,
};

function FitCamera() {
  const camera = useThree((state) => state.camera);

  useLayoutEffect(() => {
    camera.near = 0.12;
    camera.far = 30;
    camera.updateProjectionMatrix();
    return () => {
      camera.near = 0.1;
      camera.far = 80;
      camera.updateProjectionMatrix();
    };
  }, [camera]);

  return null;
}

function DeskCamera({ reduceMotion }: { reduceMotion: boolean }) {
  const controls = useRef<CameraControlsImpl>(null);
  const idle = useRef(true);

  useLayoutEffect(() => {
    const rig = controls.current;
    if (!rig) return;
    void rig.setLookAt(0.0, 2.35, 6.9, 0.0, 1.28, 0.0, false);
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
    rig.azimuthAngle += delta * 0.06;
  });

  return (
    <CameraControls
      ref={controls}
      makeDefault
      minDistance={3.6}
      maxDistance={12}
      minPolarAngle={0.35}
      maxPolarAngle={Math.PI / 2.08}
      smoothTime={0.42}
      draggingSmoothTime={0.18}
    />
  );
}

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

/** Multi-tiered architectural obsidian-glass & brushed-titanium trading console plinth. */
function ConsoleStage() {
  const brushedMap = useMemo(() => getBrushedMetalMap(), []);
  const vernierTex = useMemo(() => getVernierRingTexture(), []);

  return (
    <group>
      {/* Matte architectural studio floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} raycast={skipRaycast}>
        <circleGeometry args={[9.5, 64]} />
        <meshStandardMaterial color="#050b12" roughness={0.78} metalness={0.22} />
      </mesh>

      {/* Subtle architectural concentric grid rings */}
      {[2.9, 4.4, 5.9].map((r, i) => (
        <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]} raycast={skipRaycast}>
          <ringGeometry args={[r - 0.012, r + 0.012, 72]} />
          <meshBasicMaterial
            color={i === 1 ? "#4d8dff" : "#254860"}
            transparent
            opacity={i === 1 ? 0.35 : 0.22}
          />
        </mesh>
      ))}

      {/* Lower brushed gunmetal circular plinth */}
      <mesh position={[0, 0.055, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[2.95, 3.12, 0.11, 64]} />
        <meshPhysicalMaterial
          color="#0d1622"
          metalness={0.86}
          roughness={0.24}
          roughnessMap={brushedMap}
          clearcoat={0.22}
        />
      </mesh>

      {/* Machined chamfer accent ring */}
      <mesh position={[0, 0.112, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[2.94, 0.014, 12, 72]} />
        <meshStandardMaterial
          color="#6bb2ff"
          emissive="#4d8dff"
          emissiveIntensity={0.65}
          metalness={0.7}
          roughness={0.2}
          toneMapped={false}
        />
      </mesh>

      {/* Upper dark tempered-obsidian glass deck with crisp specular clearcoat */}
      <mesh position={[0, 0.125, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[2.76, 2.84, 0.03, 64]} />
        <meshPhysicalMaterial
          color="#08121d"
          metalness={0.32}
          roughness={0.1}
          clearcoat={0.92}
          clearcoatRoughness={0.06}
        />
      </mesh>

      {/* Contact AO shadows anchoring central chamber & flanking slider pedestals */}
      <ContactDisc position={[0, 0.142, -0.15]} radius={1.45} opacity={0.72} />
      <ContactDisc position={[-2.15, 0.142, 0.25]} radius={0.36} opacity={0.65} />
      <ContactDisc position={[2.35, 0.142, 0.25]} radius={0.36} opacity={0.65} />

      {/* Central precision dais + calibrated vernier collar beneath the Risk/Reward chamber */}
      <mesh position={[0, 0.16, -0.15]} raycast={skipRaycast}>
        <cylinderGeometry args={[1.05, 1.14, 0.05, 48]} />
        <meshPhysicalMaterial
          color="#132030"
          metalness={0.88}
          roughness={0.2}
          roughnessMap={brushedMap}
          clearcoat={0.25}
        />
      </mesh>
      <mesh position={[0, 0.162, -0.15]} raycast={skipRaycast}>
        <cylinderGeometry args={[1.095, 1.095, 0.022, 48, 1, true]} />
        <meshStandardMaterial map={vernierTex} metalness={0.85} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.187, -0.15]} rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[1.04, 0.008, 10, 48]} />
        <meshStandardMaterial
          color="#ff9b54"
          emissive="#ff8a3d"
          emissiveIntensity={0.8}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

type Props = {
  reduceMotion: boolean;
  onOpenBacktest: () => void;
};

export function TradingScene({ reduceMotion, onOpenBacktest }: Props) {
  const [draft, setDraft] = useState<TradeDraft>(initial);
  const math = useMemo(() => computeTrade(draft), [draft]);

  const onDraft = useCallback((patch: Partial<TradeDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  }, []);

  const onPrice = useCallback((key: "entry" | "stop" | "target", price: number) => {
    setDraft((prev) => ({ ...prev, [key]: price }));
  }, []);

  return (
    <>
      <color attach="background" args={["#040911"]} />
      <fog attach="fog" args={["#040911", 9, 24]} />

      {/* Lightweight procedural studio reflections (no external HDRI download) */}
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={1.9} position={[0, 6, 3]} scale={[10, 3, 1]} color="#d8ecff" />
        <Lightformer form="rect" intensity={1.25} position={[-6, 3, 2]} scale={[5, 4, 1]} color="#4d8dff" />
        <Lightformer form="rect" intensity={1.15} position={[6, 2.5, 2]} scale={[5, 4, 1]} color="#ff9b54" />
        <Lightformer form="ring" intensity={0.85} position={[0, 5, -4]} scale={6} color="#3ee0a0" />
      </Environment>

      <ambientLight intensity={0.22} />
      <hemisphereLight args={["#8cc8ff", "#040911", 0.38]} />
      <directionalLight position={[4.5, 7.5, 5.5]} intensity={1.15} color="#eef6ff" />
      <directionalLight position={[-5, 4, -3]} intensity={0.45} color="#5aa6ff" />
      <pointLight position={[0, 2.2, 0.8]} intensity={0.85} distance={7} color="#ffb37a" />

      <ConsoleStage />

      <Text
        position={[0, 3.05, -0.1]}
        fontSize={0.22}
        color="#eef5ff"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.08}
        outlineWidth={0.006}
        outlineColor="#040911"
        raycast={skipRaycast}
      >
        POSITION SIZER
      </Text>
      <Text
        position={[0, 2.8, -0.1]}
        fontSize={0.082}
        color="#7fb4e8"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.06}
        outlineWidth={0.004}
        outlineColor="#040911"
        raycast={skipRaycast}
      >
        DRAG LEVELS · ADJUST RISK · ORBIT THE CONSOLE
      </Text>

      <Html position={[0, 0.34, 1.75]} center zIndexRange={[40, 10]}>
        <button type="button" className="iris-chip bt-chip" onClick={onOpenBacktest}>
          Run backtest ↗
        </button>
      </Html>

      <RiskRewardVolume draft={draft} math={math} onPrice={onPrice} />
      <TradeControls3D draft={draft} math={math} onDraft={onDraft} />
      <CandleField reduceMotion={reduceMotion} />
      <FitCamera />
      <DeskCamera reduceMotion={reduceMotion} />
    </>
  );
}
