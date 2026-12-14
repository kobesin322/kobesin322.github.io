import { useMemo, useState } from "react";
import { Text } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { ExtrudeGeometry, Shape } from "three";
import { skipRaycast } from "../lib/skipRaycast";
import type { TradeDraft, TradeMath } from "./tradeMath";
import { lockOrbit, useYDrag } from "./useYDrag";

type KnobProps = {
  label: string;
  display: string;
  value: number;
  min: number;
  max: number;
  y0: number;
  y1: number;
  position: [number, number, number];
  rotationY?: number;
  color: string;
  onChange: (value: number) => void;
  nudge: number;
};

let sharedCardGeo: ExtrudeGeometry | null = null;
let sharedBtnGeo: ExtrudeGeometry | null = null;

function makeRoundedRectGeo(w: number, h: number, r: number, depth: number): ExtrudeGeometry {
  const hw = w / 2;
  const hh = h / 2;
  const s = new Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + r);
  s.lineTo(hw, hh - r);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - r);
  s.lineTo(-hw, -hh + r);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const geo = new ExtrudeGeometry(s, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function getCardGeo(): ExtrudeGeometry {
  if (!sharedCardGeo) sharedCardGeo = makeRoundedRectGeo(1.18, 0.48, 0.08, 0.036);
  return sharedCardGeo;
}

function getBtnGeo(): ExtrudeGeometry {
  if (!sharedBtnGeo) sharedBtnGeo = makeRoundedRectGeo(0.24, 0.16, 0.06, 0.03);
  return sharedBtnGeo;
}

function yToValue(y: number, y0: number, y1: number, min: number, max: number) {
  const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  return min + t * (max - min);
}

function valueToY(value: number, y0: number, y1: number, min: number, max: number) {
  const t = (value - min) / (max - min);
  return y0 + t * (y1 - y0);
}

function Nudge({
  position,
  label,
  color,
  onClick,
}: {
  position: [number, number, number];
  label: string;
  color: string;
  onClick: () => void;
}) {
  const { controls } = useThree();
  const [hot, setHot] = useState(false);
  const btnGeo = useMemo(() => getBtnGeo(), []);

  return (
    <group position={position}>
      <mesh
        geometry={btnGeo}
        onPointerOver={(event) => {
          event.stopPropagation();
          setHot(true);
          lockOrbit(controls, false);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHot(false);
          document.body.style.cursor = "auto";
        }}
        onPointerDown={(event) => {
          event.stopPropagation();
          lockOrbit(controls, false);
        }}
        onPointerUp={(event) => {
          event.stopPropagation();
          lockOrbit(controls, true);
        }}
        onClick={(event) => {
          event.stopPropagation();
          onClick();
        }}
      >
        <meshStandardMaterial
          color={hot ? "#182c3e" : "#0c1724"}
          emissive={color}
          emissiveIntensity={hot ? 0.35 : 0.08}
          metalness={0.72}
          roughness={0.26}
        />
      </mesh>
      <Text position={[0, 0, 0.03]} fontSize={0.095} color="#dceaf6" anchorX="center" anchorY="middle" raycast={skipRaycast}>
        {label}
      </Text>
    </group>
  );
}

/** Machined linear track slider with glowing active fill and anodized puck handle. */
function RailKnob({
  label,
  display,
  value,
  min,
  max,
  y0,
  y1,
  position,
  rotationY = 0,
  color,
  onChange,
  nudge,
}: KnobProps) {
  const y = valueToY(value, y0, y1, min, max);
  const fillH = Math.max(0.02, y - y0);
  const { begin, dragging } = useYDrag((worldY) => {
    onChange(yToValue(worldY, y0, y1, min, max));
  });
  const { controls } = useThree();
  const [hovered, setHovered] = useState(false);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base pedestal collar */}
      <mesh position={[0, 0.22, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.14, 0.18, 0.08, 24]} />
        <meshStandardMaterial color="#122030" metalness={0.85} roughness={0.24} />
      </mesh>

      {/* Recessed brushed-titanium guide rail */}
      <mesh position={[0, (y0 + y1) / 2, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.022, 0.022, y1 - y0, 14]} />
        <meshStandardMaterial color="#1b2d40" metalness={0.82} roughness={0.28} />
      </mesh>

      {/* Luminous active fill bar */}
      <mesh position={[0, y0 + fillH / 2, 0.012]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.014, 0.014, fillH, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.95} toneMapped={false} />
      </mesh>

      {/* Machined puck handle */}
      <group position={[0, y, 0]}>
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          onPointerOver={(event) => {
            event.stopPropagation();
            setHovered(true);
            lockOrbit(controls, false);
            document.body.style.cursor = "ns-resize";
          }}
          onPointerOut={() => {
            setHovered(false);
            if (!dragging.current) lockOrbit(controls, true);
            document.body.style.cursor = "auto";
          }}
          onPointerDown={(event) => {
            event.stopPropagation();
            lockOrbit(controls, false);
            begin(y);
          }}
        >
          <cylinderGeometry args={[hovered ? 0.135 : 0.12, hovered ? 0.135 : 0.12, 0.075, 24]} />
          <meshStandardMaterial
            color="#152434"
            emissive={color}
            emissiveIntensity={hovered ? 0.45 : 0.18}
            metalness={0.85}
            roughness={0.2}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.036]} raycast={skipRaycast}>
          <torusGeometry args={[0.088, 0.014, 10, 24]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.1} toneMapped={false} />
        </mesh>
      </group>

      <Nudge
        position={[0, y1 + 0.2, 0]}
        label="+"
        color={color}
        onClick={() => onChange(Math.min(max, value + nudge))}
      />
      <Nudge
        position={[0, y0 - 0.2, 0]}
        label="−"
        color={color}
        onClick={() => onChange(Math.max(min, value - nudge))}
      />

      <Text
        position={[0, y1 + 0.52, 0]}
        fontSize={0.075}
        color="#8aa8c2"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.1}
        raycast={skipRaycast}
      >
        {label}
      </Text>
      <Text
        position={[0, y1 + 0.38, 0]}
        fontSize={0.125}
        color={color}
        anchorX="center"
        anchorY="middle"
        raycast={skipRaycast}
      >
        {display}
      </Text>
    </group>
  );
}

/** Rounded frosted-glass & anodized-metal spatial readout plaque. */
function StatCard({
  label,
  value,
  color,
  position,
  rotationY = 0,
}: {
  label: string;
  value: string;
  color: string;
  position: [number, number, number];
  rotationY?: number;
}) {
  const cardGeo = useMemo(() => getCardGeo(), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Rounded dark metallic glass body */}
      <mesh geometry={cardGeo} raycast={skipRaycast}>
        <meshStandardMaterial
          color="#0a1522"
          metalness={0.62}
          roughness={0.18}
          transparent
          opacity={0.9}
        />
      </mesh>
      {/* Crisp glowing accent bar along left edge */}
      <mesh position={[-0.51, 0, 0.025]} raycast={skipRaycast}>
        <boxGeometry args={[0.028, 0.3, 0.012]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.15} toneMapped={false} />
      </mesh>
      <Text
        position={[-0.4, 0.1, 0.028]}
        fontSize={0.068}
        color="#89a5be"
        anchorX="left"
        anchorY="middle"
        letterSpacing={0.1}
        raycast={skipRaycast}
      >
        {label}
      </Text>
      <Text
        position={[-0.4, -0.075, 0.028]}
        fontSize={0.155}
        color={color}
        anchorX="left"
        anchorY="middle"
        raycast={skipRaycast}
      >
        {value}
      </Text>
    </group>
  );
}

type Props = {
  draft: TradeDraft;
  math: TradeMath;
  onDraft: (patch: Partial<TradeDraft>) => void;
};

export function TradeControls3D({ draft, math, onDraft }: Props) {
  return (
    <>
      <RailKnob
        label="EQUITY"
        display={`$${draft.equity.toLocaleString()}`}
        value={draft.equity}
        min={5000}
        max={80000}
        y0={0.55}
        y1={2.1}
        position={[-2.15, 0, 0.25]}
        rotationY={0.22}
        color="#6bb2ff"
        nudge={1000}
        onChange={(value) => onDraft({ equity: Math.round(value / 100) * 100 })}
      />
      <RailKnob
        label="RISK %"
        display={`${draft.riskPct.toFixed(1)}%`}
        value={draft.riskPct}
        min={0.1}
        max={3}
        y0={0.55}
        y1={2.1}
        position={[2.35, 0, 0.25]}
        rotationY={-0.22}
        color="#ff9b54"
        nudge={0.1}
        onChange={(value) => onDraft({ riskPct: Math.round(value * 10) / 10 })}
      />

      {/* Left cockpit HUD stack */}
      <StatCard
        label="SIDE"
        value={math.side.toUpperCase()}
        color="#e8f2fc"
        position={[-3.35, 1.85, 0.85]}
        rotationY={0.34}
      />
      <StatCard
        label="R : R"
        value={`1 : ${math.rr.toFixed(2)}`}
        color="#2ad894"
        position={[-3.35, 1.25, 0.85]}
        rotationY={0.34}
      />
      <StatCard
        label="RISK $"
        value={`$${math.riskDollars.toFixed(0)}`}
        color="#f25568"
        position={[-3.35, 0.65, 0.85]}
        rotationY={0.34}
      />

      {/* Right cockpit HUD stack */}
      <StatCard
        label="REWARD $"
        value={`$${math.rewardDollars.toFixed(0)}`}
        color="#2ad894"
        position={[3.45, 1.55, 0.85]}
        rotationY={-0.34}
      />
      <StatCard
        label="SHARES"
        value={math.qty.toFixed(0)}
        color="#ff9b54"
        position={[3.45, 0.95, 0.85]}
        rotationY={-0.34}
      />
    </>
  );
}
