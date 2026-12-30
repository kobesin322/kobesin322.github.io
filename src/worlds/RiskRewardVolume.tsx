import { useMemo, useState } from "react";
import { Billboard, Text } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { DoubleSide, ExtrudeGeometry, Shape } from "three";
import type { TradeDraft, TradeMath } from "./tradeMath";
import { skipRaycast } from "../lib/skipRaycast";
import { PRICE_MAX, PRICE_MIN, priceForY, roundPrice, yForPrice } from "./chartScale";
import { lockOrbit, useYDrag } from "./useYDrag";

type Props = {
  draft: TradeDraft;
  math: TradeMath;
  onPrice: (key: "entry" | "stop" | "target", price: number) => void;
};

let sharedPillGeo: ExtrudeGeometry | null = null;

function getPillGeometry(): ExtrudeGeometry {
  if (sharedPillGeo) return sharedPillGeo;
  const w = 0.72;
  const h = 0.22;
  const r = h / 2;
  const hw = w / 2;
  const hh = h / 2;
  const s = new Shape();
  s.moveTo(-hw + r, -hh);
  s.lineTo(hw - r, -hh);
  s.quadraticCurveTo(hw, -hh, hw, 0);
  s.quadraticCurveTo(hw, hh, hw - r, hh);
  s.lineTo(-hw + r, hh);
  s.quadraticCurveTo(-hw, hh, -hw, 0);
  s.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  const geo = new ExtrudeGeometry(s, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -0.0175);
  sharedPillGeo = geo;
  return geo;
}

function LevelHandle({
  y,
  color,
  tag,
  price,
  onY,
}: {
  y: number;
  color: string;
  tag: string;
  price: string;
  onY: (worldY: number) => void;
}) {
  const { begin, dragging } = useYDrag(onY);
  const { controls } = useThree();
  const [hovered, setHovered] = useState(false);
  const pillGeo = useMemo(() => getPillGeometry(), []);

  return (
    <group position={[0, y, 0]}>
      {/* Sleek laser-etched level perimeter ring */}
      <mesh rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[0.56, 0.011, 10, 48]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={hovered ? 1.25 : 0.75}
          metalness={0.6}
          roughness={0.2}
          toneMapped={false}
        />
      </mesh>

      {/* Precision horizontal arm to the drag handle */}
      <mesh position={[0.74, 0, 0]} rotation={[0, 0, Math.PI / 2]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.008, 0.008, 0.38, 8]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.6} metalness={0.7} roughness={0.25} />
      </mesh>

      {/* Machined pill drag handle with integrated price readout */}
      <Billboard position={[1.28, 0, 0]} follow>
        <mesh
          geometry={pillGeo}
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
          <meshStandardMaterial
            color={hovered ? "#15283a" : "#0b1622"}
            emissive={color}
            emissiveIntensity={hovered ? 0.35 : 0.14}
            metalness={0.65}
            roughness={0.22}
          />
        </mesh>
        {/* Glowing status dot on left of pill */}
        <mesh position={[-0.25, 0, 0.028]} raycast={skipRaycast}>
          <circleGeometry args={[0.042, 16]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <Text
          position={[-0.16, 0, 0.03]}
          fontSize={0.072}
          color="#9cb4c8"
          anchorX="left"
          anchorY="middle"
          raycast={skipRaycast}
        >
          {tag}
        </Text>
        <Text
          position={[0.28, 0, 0.03]}
          fontSize={0.085}
          color={color}
          anchorX="right"
          anchorY="middle"
          raycast={skipRaycast}
        >
          {price}
        </Text>
      </Billboard>
    </group>
  );
}

const PILLAR_OFFSETS: [number, number][] = [
  [-0.64, -0.48],
  [0.64, -0.48],
  [-0.64, 0.48],
  [0.64, 0.48],
];

export function RiskRewardVolume({ draft, math, onPrice }: Props) {
  const yEntry = yForPrice(draft.entry);
  const yStop = yForPrice(draft.stop);
  const yTarget = yForPrice(draft.target);
  const riskH = Math.max(0.06, Math.abs(yEntry - yStop));
  const rewardH = Math.max(0.06, Math.abs(yEntry - yTarget));
  const rewardRadius = 0.34 + Math.min(0.14, Math.max(0, (math.rr - 1) * 0.045));

  return (
    <group position={[0, 0, -0.15]}>
      {/* 4 slim brushed-titanium chamber corner pillars + end caps */}
      {PILLAR_OFFSETS.map(([px, pz], idx) => (
        <group key={idx} position={[px, 0, pz]}>
          <mesh position={[0, 1.38, 0]} raycast={skipRaycast}>
            <cylinderGeometry args={[0.012, 0.012, 2.38, 12]} />
            <meshStandardMaterial color="#466885" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 2.57, 0]} raycast={skipRaycast}>
            <cylinderGeometry args={[0.024, 0.024, 0.035, 12]} />
            <meshStandardMaterial color="#688fb0" metalness={0.9} roughness={0.18} />
          </mesh>
        </group>
      ))}

      {/* Outer precision optical-glass containment cylinder */}
      <mesh position={[0, 1.38, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.78, 0.78, 2.36, 48, 1, true]} />
        <meshStandardMaterial
          color="#7ab8ff"
          metalness={0.92}
          roughness={0.08}
          transparent
          opacity={0.075}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>

      {/* Top architectural crown ring of the glass chamber */}
      <mesh position={[0, 2.57, 0]} rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[0.79, 0.015, 10, 48]} />
        <meshStandardMaterial color="#496f8f" metalness={0.88} roughness={0.2} />
      </mesh>

      {/* Graduated horizontal price-scale reference ticks + axis labels */}
      {[0, 0.25, 0.5, 0.75, 1].map((t) => {
        const p = PRICE_MIN + t * (PRICE_MAX - PRICE_MIN);
        const y = yForPrice(p);
        return (
          <group key={t} position={[-0.64, y, 0]}>
            <mesh raycast={skipRaycast}>
              <boxGeometry args={[0.12, 0.006, 0.96]} />
              <meshStandardMaterial color="#2a4a64" metalness={0.6} roughness={0.35} transparent opacity={0.45} />
            </mesh>
            <Text
              position={[-0.14, 0, 0.48]}
              fontSize={0.068}
              color="#8ab8de"
              anchorX="right"
              anchorY="middle"
              raycast={skipRaycast}
            >
              {p.toFixed(0)}
            </Text>
          </group>
        );
      })}

      {/* Translucent glass Risk volume + inner core column */}
      <mesh position={[0, (yEntry + yStop) / 2, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.34, 0.34, riskH, 36]} />
        <meshStandardMaterial
          color="#f25568"
          emissive="#f25568"
          emissiveIntensity={0.35}
          transparent
          opacity={0.42}
          roughness={0.12}
          metalness={0.22}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, (yEntry + yStop) / 2, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.075, 0.075, Math.max(0.02, riskH - 0.03), 20]} />
        <meshStandardMaterial
          color="#ff8fa0"
          emissive="#f25568"
          emissiveIntensity={0.75}
          transparent
          opacity={0.55}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Translucent glass Reward volume + inner core column */}
      <mesh position={[0, (yEntry + yTarget) / 2, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[rewardRadius, rewardRadius, rewardH, 36]} />
        <meshStandardMaterial
          color="#2ad894"
          emissive="#2ad894"
          emissiveIntensity={0.38}
          transparent
          opacity={0.4}
          roughness={0.12}
          metalness={0.22}
          depthWrite={false}
        />
      </mesh>
      <mesh position={[0, (yEntry + yTarget) / 2, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.085, 0.085, Math.max(0.02, rewardH - 0.03), 20]} />
        <meshStandardMaterial
          color="#9ff4d2"
          emissive="#2ad894"
          emissiveIntensity={0.8}
          transparent
          opacity={0.52}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Crisp luminous Entry plane disc */}
      <mesh position={[0, yEntry, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.56, 0.56, 0.012, 48]} />
        <meshStandardMaterial
          color="#ff9b54"
          emissive="#ff8a3d"
          emissiveIntensity={0.85}
          metalness={0.4}
          roughness={0.2}
          transparent
          opacity={0.78}
          toneMapped={false}
        />
      </mesh>

      <LevelHandle
        y={yTarget}
        color="#2ad894"
        tag="TP"
        price={draft.target.toFixed(1)}
        onY={(worldY) => onPrice("target", roundPrice(priceForY(worldY)))}
      />
      <LevelHandle
        y={yEntry}
        color="#ff9b54"
        tag="EN"
        price={draft.entry.toFixed(1)}
        onY={(worldY) => onPrice("entry", roundPrice(priceForY(worldY)))}
      />
      <LevelHandle
        y={yStop}
        color="#f25568"
        tag="SL"
        price={draft.stop.toFixed(1)}
        onY={(worldY) => onPrice("stop", roundPrice(priceForY(worldY)))}
      />

      {riskH > 0.24 && (
        <Text
          position={[0, (yEntry + yStop) / 2, 0.42]}
          fontSize={0.072}
          color="#ffc2ca"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.08}
          raycast={skipRaycast}
        >
          RISK
        </Text>
      )}
      {rewardH > 0.24 && (
        <Text
          position={[0, (yEntry + yTarget) / 2, rewardRadius + 0.08]}
          fontSize={0.072}
          color="#c2ffea"
          anchorX="center"
          anchorY="middle"
          letterSpacing={0.08}
          raycast={skipRaycast}
        >
          REWARD
        </Text>
      )}
    </group>
  );
}
