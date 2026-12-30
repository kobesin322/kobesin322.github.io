import { useMemo } from "react";
import {
  AdditiveBlending,
  CatmullRomCurve3,
  DoubleSide,
  TubeGeometry,
  Vector3,
} from "three";
import { glowIntensity } from "../lib/color";
import { skipRaycast } from "../lib/skipRaycast";
import { GlowSprite } from "./GlowSprite";
import { getBrushedMetalMap, getVernierRingTexture } from "./pbrTextures";
import { getBeveledPrismGeometry } from "./TradingCraft";

type Props = {
  starId?: string;
  color: string;
  luminosity: number;
  active: boolean;
};

let sharedForecastMeanTube: TubeGeometry | null = null;
let sharedForecastUpperTube: TubeGeometry | null = null;
let sharedForecastLowerTube: TubeGeometry | null = null;

function getForecastTubes() {
  if (!sharedForecastMeanTube) {
    const mean = new CatmullRomCurve3([
      new Vector3(-0.26, -0.05, 0.02),
      new Vector3(-0.12, 0.04, -0.02),
      new Vector3(0.02, -0.01, 0.03),
      new Vector3(0.14, 0.11, 0.0),
      new Vector3(0.27, 0.18, -0.02),
    ]);
    const upper = new CatmullRomCurve3([
      new Vector3(0.02, 0.02, 0.03),
      new Vector3(0.14, 0.18, 0.0),
      new Vector3(0.27, 0.28, -0.02),
    ]);
    const lower = new CatmullRomCurve3([
      new Vector3(0.02, -0.04, 0.03),
      new Vector3(0.14, 0.04, 0.0),
      new Vector3(0.27, 0.08, -0.02),
    ]);
    sharedForecastMeanTube = new TubeGeometry(mean, 28, 0.013, 8, false);
    sharedForecastUpperTube = new TubeGeometry(upper, 18, 0.006, 6, false);
    sharedForecastLowerTube = new TubeGeometry(lower, 18, 0.006, 6, false);
  }
  return {
    meanTube: sharedForecastMeanTube!,
    upperTube: sharedForecastUpperTube!,
    lowerTube: sharedForecastLowerTube!,
  };
}

/** 1. Forecasting: Chrono-Wave Telemetry Array (historical bars + walk-forward horizon gate + prediction band). */
function ForecastingCraft({ color, emit }: { color: string; emit: number }) {
  const { meanTube, upperTube, lowerTube } = useMemo(() => getForecastTubes(), []);
  const barGeo = useMemo(() => getBeveledPrismGeometry(), []);
  const vernierTex = useMemo(() => getVernierRingTexture(), []);
  const bars = [-0.23, -0.14, -0.05, 0.04, 0.13, 0.22];
  const heights = [0.09, 0.15, 0.12, 0.18, 0.23, 0.28];

  return (
    <group>
      {/* Titanium instrument plinth + vernier time-window collar */}
      <mesh position={[0, -0.13, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.31, 0.34, 0.045, 32]} />
        <meshPhysicalMaterial color="#111a26" metalness={0.88} roughness={0.2} clearcoat={0.4} />
      </mesh>
      <mesh position={[0, -0.11, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.315, 0.315, 0.014, 32, 1, true]} />
        <meshStandardMaterial map={vernierTex} metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Time-series load bars (solid historical -> translucent forecast horizon) */}
      {bars.map((bx, i) => {
        const future = i >= 3;
        const h = heights[i];
        return (
          <mesh
            key={bx}
            geometry={barGeo}
            position={[bx, -0.1 + h / 2, 0]}
            scale={[0.045, h, 0.055]}
            raycast={skipRaycast}
          >
            <meshPhysicalMaterial
              color={future ? color : "#5882a8"}
              emissive={color}
              emissiveIntensity={future ? emit * 0.72 : emit * 0.18}
              metalness={0.35}
              roughness={0.16}
              clearcoat={0.75}
              transparent={future}
              opacity={future ? 0.72 : 1}
            />
          </mesh>
        );
      })}

      {/* Walk-forward t=0 cutoff ring gate */}
      <mesh position={[0.02, 0.04, 0]} rotation={[0, Math.PI / 2, 0]} raycast={skipRaycast}>
        <torusGeometry args={[0.17, 0.007, 8, 28]} />
        <meshStandardMaterial color="#ffd36a" emissive="#ffd36a" emissiveIntensity={0.85} toneMapped={false} />
      </mesh>

      {/* Mean forecast spline + upper/lower prediction interval bands */}
      <mesh geometry={meanTube} raycast={skipRaycast}>
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emit * 1.2} toneMapped={false} />
      </mesh>
      <mesh geometry={upperTube} raycast={skipRaycast}>
        <meshBasicMaterial color="#b6f4ff" transparent opacity={0.62} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh geometry={lowerTube} raycast={skipRaycast}>
        <meshBasicMaterial color="#b6f4ff" transparent opacity={0.62} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** 2. Dashboards: Spatial Analytics Triptych (curved cockpit rail + 3 clearcoated glass KPI screens). */
function DashboardsCraft({ color, emit }: { color: string; emit: number }) {
  const barGeo = useMemo(() => getBeveledPrismGeometry(), []);
  const panels = [
    { x: -0.22, z: 0.04, rotY: 0.34, w: 0.17, h: 0.22 },
    { x: 0, z: -0.02, rotY: 0, w: 0.22, h: 0.25 },
    { x: 0.22, z: 0.04, rotY: -0.34, w: 0.17, h: 0.22 },
  ];

  return (
    <group>
      {/* Brushed titanium pedestal + curved mounting spar */}
      <mesh position={[0, -0.14, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.18, 0.22, 0.04, 24]} />
        <meshPhysicalMaterial color="#121c26" metalness={0.88} roughness={0.2} clearcoat={0.35} />
      </mesh>
      <mesh position={[0, -0.05, -0.03]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.018, 0.018, 0.18, 12]} />
        <meshStandardMaterial color="#7b8ea4" metalness={0.88} roughness={0.22} />
      </mesh>
      <mesh position={[0, 0.02, 0.12]} rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[0.26, 0.009, 8, 28, Math.PI * 0.72]} />
        <meshStandardMaterial color="#6e8298" metalness={0.88} roughness={0.22} />
      </mesh>

      {/* 3 floating clearcoated glass telemetry panes + 3D metric bars */}
      {panels.map((p, idx) => (
        <group key={idx} position={[p.x, 0.04, p.z]} rotation={[0, p.rotY, 0]}>
          <mesh geometry={barGeo} scale={[p.w, p.h, 0.022]} raycast={skipRaycast}>
            <meshPhysicalMaterial
              color="#0b1822"
              metalness={0.35}
              roughness={0.08}
              clearcoat={1}
              clearcoatRoughness={0.05}
            />
          </mesh>
          {/* Glowing KPI header rule */}
          <mesh position={[0, p.h * 0.32, 0.014]} raycast={skipRaycast}>
            <boxGeometry args={[p.w * 0.76, 0.014, 0.006]} />
            <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emit * 1.1} toneMapped={false} />
          </mesh>
          {/* Miniature 3D chart columns on center pane, anomaly beacon on right pane */}
          {idx === 1 ? (
            [-0.05, 0, 0.05].map((cx, ci) => (
              <mesh
                key={cx}
                position={[cx, -0.04 + ci * 0.018, 0.015]}
                raycast={skipRaycast}
              >
                <boxGeometry args={[0.026, 0.055 + ci * 0.035, 0.008]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emit * 0.85} toneMapped={false} />
              </mesh>
            ))
          ) : (
            <mesh position={[0, -0.02, 0.015]} raycast={skipRaycast}>
              <ringGeometry args={[0.026, 0.042, 18]} />
              <meshBasicMaterial color={idx === 2 ? "#ffd36a" : color} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
    </group>
  );
}

/** 3. Agents: Autonomous Neural Extraction Relay (octahedral reasoning core + 3 synchronized satellite pods). */
function AgentsCraft({ color, emit }: { color: string; emit: number }) {
  const podAngles = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3];

  return (
    <group>
      {/* Central faceted clearcoat reasoning core */}
      <mesh raycast={skipRaycast}>
        <octahedronGeometry args={[0.145, 0]} />
        <meshPhysicalMaterial
          color="#1e1630"
          emissive={color}
          emissiveIntensity={emit * 0.75}
          metalness={0.78}
          roughness={0.14}
          clearcoat={0.9}
          toneMapped={false}
        />
      </mesh>
      <mesh rotation={[0.5, 0.5, 0]} raycast={skipRaycast}>
        <icosahedronGeometry args={[0.185, 0]} />
        <meshStandardMaterial color={color} wireframe transparent opacity={0.42} toneMapped={false} />
      </mesh>

      {/* Dual intersecting structured-output bus rings */}
      <mesh rotation={[Math.PI / 2.4, 0.25, 0]} raycast={skipRaycast}>
        <torusGeometry args={[0.3, 0.009, 10, 40]} />
        <meshStandardMaterial color="#8f7cc4" metalness={0.88} roughness={0.2} />
      </mesh>
      <mesh rotation={[-Math.PI / 3, -0.4, 0.3]} raycast={skipRaycast}>
        <torusGeometry args={[0.25, 0.006, 8, 36]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={emit * 0.65} toneMapped={false} />
      </mesh>

      {/* 3 orbiting extraction agent pods linked on the primary ring */}
      {podAngles.map((a) => (
        <group
          key={a}
          position={[Math.cos(a) * 0.3, Math.sin(a) * 0.12, Math.sin(a) * 0.27]}
        >
          <mesh raycast={skipRaycast}>
            <dodecahedronGeometry args={[0.048, 0]} />
            <meshPhysicalMaterial color="#201a32" metalness={0.85} roughness={0.18} clearcoat={0.7} />
          </mesh>
          <mesh raycast={skipRaycast}>
            <sphereGeometry args={[0.026, 10, 10]} />
            <meshBasicMaterial color="#efe4ff" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** 4. Geo: Geodesic Meridian Armillary Globe (23.5° tilted brass gimbal + meridian cage + regional tell pins). */
function GeoCraft({ color, emit }: { color: string; emit: number }) {
  const pins: [number, number, number][] = [
    [0.12, 0.08, 0.11],
    [-0.1, -0.05, 0.14],
    [0.04, 0.14, -0.11],
  ];

  return (
    <group>
      {/* Pedestal foot + C-arm meridian cradle */}
      <mesh position={[0, -0.26, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.13, 0.17, 0.04, 24]} />
        <meshPhysicalMaterial color="#141e2e" metalness={0.88} roughness={0.2} clearcoat={0.35} />
      </mesh>
      <mesh position={[0, -0.21, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.02, 0.024, 0.07, 12]} />
        <meshStandardMaterial color="#c8a04a" metalness={0.9} roughness={0.18} />
      </mesh>

      {/* 23.5-degree axial tilt armillary globe */}
      <group position={[0, 0.02, 0]} rotation={[0, 0, -0.41]}>
        {/* Outer brass meridian ring & axial spindle */}
        <mesh raycast={skipRaycast}>
          <torusGeometry args={[0.235, 0.011, 10, 44]} />
          <meshStandardMaterial color="#cfa54c" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh raycast={skipRaycast}>
          <cylinderGeometry args={[0.007, 0.007, 0.49, 8]} />
          <meshStandardMaterial color="#dce4f2" metalness={0.9} roughness={0.18} />
        </mesh>

        {/* Obsidian ocean core sphere */}
        <mesh raycast={skipRaycast}>
          <sphereGeometry args={[0.172, 24, 24]} />
          <meshPhysicalMaterial
            color="#0b172a"
            metalness={0.55}
            roughness={0.18}
            clearcoat={0.88}
            clearcoatRoughness={0.08}
          />
        </mesh>

        {/* Luminous geodesic latitude/longitude wireframe shell */}
        <mesh raycast={skipRaycast}>
          <sphereGeometry args={[0.182, 14, 10]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={emit * 0.55}
            wireframe
            transparent
            opacity={0.45}
            toneMapped={false}
          />
        </mesh>

        {/* Glowing regional tell pins */}
        {pins.map(([px, py, pz], idx) => (
          <mesh key={idx} position={[px, py, pz]} raycast={skipRaycast}>
            <sphereGeometry args={[0.022, 10, 10]} />
            <meshBasicMaterial color={idx === 0 ? "#ffd36a" : "#b8d8ff"} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** 5. Craft: Precision Vernier Caliper / Live-Widget Mechanism (calibrated gear bezel + dual jaws + radiant core). */
function CraftMechanism({ color, emit }: { color: string; emit: number }) {
  const vernierTex = useMemo(() => getVernierRingTexture(), []);
  const brushedMap = useMemo(() => getBrushedMetalMap(), []);
  const teeth = 12;

  return (
    <group>
      {/* Outer machined gear-tooth vernier wheel */}
      <mesh raycast={skipRaycast}>
        <torusGeometry args={[0.25, 0.022, 12, 44]} />
        <meshPhysicalMaterial
          color="#1c202a"
          metalness={0.9}
          roughness={0.18}
          roughnessMap={brushedMap}
          clearcoat={0.4}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.248, 0.248, 0.028, 36, 1, true]} />
        <meshStandardMaterial map={vernierTex} metalness={0.86} roughness={0.22} side={DoubleSide} />
      </mesh>

      {Array.from({ length: teeth }, (_, i) => {
        const a = (i / teeth) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.28, Math.sin(a) * 0.28, 0]}
            rotation={[0, 0, a]}
            raycast={skipRaycast}
          >
            <boxGeometry args={[0.032, 0.024, 0.034]} />
            <meshStandardMaterial color="#cfd6e2" metalness={0.9} roughness={0.18} />
          </mesh>
        );
      })}

      {/* Opposed vernier caliper jaws cradling the live-widget crystal */}
      {([-1, 1] as const).map((side) => (
        <mesh key={side} position={[side * 0.145, 0, 0]} raycast={skipRaycast}>
          <boxGeometry args={[0.075, 0.14, 0.05]} />
          <meshStandardMaterial color="#2c3340" metalness={0.86} roughness={0.22} />
        </mesh>
      ))}

      {/* Suspended radiant live-demo widget crystal */}
      <mesh rotation={[0.4, 0.6, 0.2]} raycast={skipRaycast}>
        <octahedronGeometry args={[0.105, 0]} />
        <meshPhysicalMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emit * 1.05}
          metalness={0.35}
          roughness={0.08}
          clearcoat={1}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Fallback machined orbital telemetry probe if a future starId has no custom archetype. */
function DefaultProbe({ color, emit }: { color: string; emit: number }) {
  return (
    <group>
      <mesh rotation={[Math.PI / 2, Math.PI / 8, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.105, 0.115, 0.26, 8]} />
        <meshStandardMaterial color="#18202c" metalness={0.86} roughness={0.22} />
      </mesh>
      <mesh rotation={[Math.PI / 2, Math.PI / 8, 0]} position={[0, 0, -0.02]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.112, 0.112, 0.09, 8]} />
        <meshStandardMaterial color="#c99a3e" metalness={0.88} roughness={0.24} />
      </mesh>
      {([-1, 1] as const).map((side) => (
        <mesh key={side} position={[side * 0.285, 0, 0]} rotation={[0.18, 0, side * -0.06]} raycast={skipRaycast}>
          <boxGeometry args={[0.32, 0.012, 0.18]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={emit * 0.88}
            roughness={0.14}
            metalness={0.35}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

/**
 * Domain-bespoke 3D instrument sculptures for every concept star in the constellation.
 */
export function SatelliteCraft({ starId, color, luminosity, active }: Props) {
  const emit = glowIntensity(luminosity, active);

  return (
    <group>
      {starId === "forecasting" ? (
        <ForecastingCraft color={color} emit={emit} />
      ) : starId === "dashboards" ? (
        <DashboardsCraft color={color} emit={emit} />
      ) : starId === "agents" ? (
        <AgentsCraft color={color} emit={emit} />
      ) : starId === "geo" ? (
        <GeoCraft color={color} emit={emit} />
      ) : starId === "craft" ? (
        <CraftMechanism color={color} emit={emit} />
      ) : (
        <DefaultProbe color={color} emit={emit} />
      )}
      <GlowSprite
        color={color}
        scale={(active ? 1.45 : 0.95) * (0.7 + luminosity * 0.5)}
        opacity={0.26 + luminosity * 0.26}
      />
    </group>
  );
}
