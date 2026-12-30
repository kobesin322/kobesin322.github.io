import { useMemo } from "react";
import {
  DoubleSide,
  ExtrudeGeometry,
  LatheGeometry,
  Shape,
  Vector2,
} from "three";
import { glowIntensity } from "../lib/color";
import { skipRaycast } from "../lib/skipRaycast";
import { GlowSprite } from "./GlowSprite";
import {
  getBrushedMetalMap,
  getKnurlBumpMap,
  getLeatherGrainMap,
  getLensBarrelScaleTexture,
  getShutterDialTexture,
} from "./pbrTextures";

type Props = {
  color: string;
  luminosity: number;
  active: boolean;
  /** Product-hero key/fill on the body. Off while the star scales into a dive. */
  lit?: boolean;
  glow?: boolean;
  /** Extra lens rings + 9-blade curved iris. Used in the photography interior. */
  detail?: "star" | "studio";
  /** 0 closed → 1 open. Studio only. */
  iris?: number;
  /** When true, meshes participate in pointer hits (studio camera click). */
  pickable?: boolean;
};

let sharedChassisGeo: ExtrudeGeometry | null = null;
let sharedPlateGeo: ExtrudeGeometry | null = null;
let sharedWrapGeo: ExtrudeGeometry | null = null;
let sharedMountLathe: LatheGeometry | null = null;
let sharedHoodBaffleLathe: LatheGeometry | null = null;
let sharedBladeGeo: ExtrudeGeometry | null = null;

/** Rounded stadium footprint extruded along Y for classic Leica M-series rounded end-caps. */
function makeStadiumExtrude(width: number, depth: number, height: number, bevel: number): ExtrudeGeometry {
  const r = depth / 2;
  const straight = Math.max(0.01, width / 2 - r);
  const s = new Shape();
  s.moveTo(-straight, -r);
  s.lineTo(straight, -r);
  s.absarc(straight, 0, r, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-straight, r);
  s.absarc(-straight, 0, r, Math.PI / 2, Math.PI * 1.5, false);

  const geo = new ExtrudeGeometry(s, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.9,
    bevelSegments: 3,
    curveSegments: 18,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -height / 2, 0);
  return geo;
}

/** Curved crescent aperture diaphragm blade geometry. */
function makeIrisBladeGeo(): ExtrudeGeometry {
  const s = new Shape();
  s.moveTo(-0.028, -0.004);
  s.quadraticCurveTo(0.002, 0.012, 0.032, 0.002);
  s.quadraticCurveTo(0.008, -0.008, -0.028, -0.004);
  return new ExtrudeGeometry(s, {
    depth: 0.0018,
    bevelEnabled: false,
    curveSegments: 10,
  });
}

function getCameraGeometries() {
  if (!sharedChassisGeo) sharedChassisGeo = makeStadiumExtrude(0.52, 0.2, 0.245, 0.006);
  if (!sharedPlateGeo) sharedPlateGeo = makeStadiumExtrude(0.524, 0.204, 0.042, 0.0075);
  if (!sharedWrapGeo) sharedWrapGeo = makeStadiumExtrude(0.528, 0.208, 0.176, 0.003);

  if (!sharedMountLathe) {
    // Revolved chrome bayonet flange + stepped chamfer collar (along Y, rotated to +Z)
    const pts = [
      new Vector2(0.094, 0.0),
      new Vector2(0.126, 0.0),
      new Vector2(0.126, 0.018),
      new Vector2(0.119, 0.026),
      new Vector2(0.119, 0.038),
      new Vector2(0.109, 0.044),
      new Vector2(0.094, 0.044),
    ];
    sharedMountLathe = new LatheGeometry(pts, 36);
    sharedMountLathe.rotateX(Math.PI / 2);
  }

  if (!sharedHoodBaffleLathe) {
    // Stepped conical front lens baffle & filter thread bezel
    const pts = [
      new Vector2(0.077, 0.218),
      new Vector2(0.088, 0.224),
      new Vector2(0.097, 0.232),
      new Vector2(0.102, 0.238),
      new Vector2(0.102, 0.248),
      new Vector2(0.096, 0.252),
      new Vector2(0.085, 0.242),
      new Vector2(0.077, 0.234),
    ];
    sharedHoodBaffleLathe = new LatheGeometry(pts, 36);
    sharedHoodBaffleLathe.rotateX(Math.PI / 2);
  }

  if (!sharedBladeGeo) sharedBladeGeo = makeIrisBladeGeo();

  return {
    chassis: sharedChassisGeo,
    plate: sharedPlateGeo,
    wrap: sharedWrapGeo,
    mountLathe: sharedMountLathe,
    baffleLathe: sharedHoodBaffleLathe,
    bladeGeo: sharedBladeGeo,
  };
}

const BLADE_ANGLES = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (i / 9) * Math.PI * 2);

/**
 * CAD-grade procedural rangefinder camera (2026 PBR & Lathe standard):
 * - Stadium-extruded rounded body with pebble vulcanite bump-mapped wrap
 * - Anisotropic brushed silver-chrome top/base plates with clearcoat sheen
 * - Knurled dials with engraved shutter-speed cap (`1000..B..A`) & brass soft-release
 * - Mechanical frame-preview & self-timer front levers + rear sapphire OLED & button cluster
 * - Lathe-turned stepped Summilux prime barrel with engraved f-stop/distance markings,
 *   9-blade curved iris diaphragm, and thin-film iridescent multi-coated meniscus doublet
 */
export function CameraCraft({
  color,
  luminosity,
  active,
  lit = false,
  glow = true,
  detail = "star",
  iris = 0.62,
  pickable = false,
}: Props) {
  const emit = glowIntensity(luminosity, active) * 0.22;
  const studio = detail === "studio";
  const segs = studio ? 36 : 18;
  const open = Math.min(1, Math.max(0.08, iris));
  const cast = pickable ? undefined : skipRaycast;

  const { chassis, plate, wrap, mountLathe, baffleLathe, bladeGeo } = useMemo(
    () => getCameraGeometries(),
    [],
  );
  const leatherMap = useMemo(() => getLeatherGrainMap(), []);
  const brushedMap = useMemo(() => getBrushedMetalMap(), []);
  const knurlMap = useMemo(() => getKnurlBumpMap(), []);
  const lensScaleTex = useMemo(() => getLensBarrelScaleTexture(), []);
  const shutterDialTex = useMemo(() => getShutterDialTexture(), []);

  const apertureRadius = 0.012 + open * 0.056;

  return (
    <group>
      {/* Rounded machined magnesium-alloy inner chassis */}
      <mesh geometry={chassis} raycast={cast}>
        <meshStandardMaterial color="#232830" metalness={0.85} roughness={0.22} />
      </mesh>

      {/* Tactile pebble-vulcanite leatherette wrap with procedural bump & subtle sheen */}
      <mesh geometry={wrap} position={[0, -0.012, 0]} raycast={cast}>
        <meshPhysicalMaterial
          color="#1a1211"
          bumpMap={leatherMap}
          bumpScale={0.0042}
          roughnessMap={leatherMap}
          roughness={0.82}
          metalness={0.06}
          sheen={0.28}
          sheenRoughness={0.65}
          sheenColor="#4a3530"
        />
      </mesh>

      {/* Brushed silver-chrome top plate with anisotropic micro-grain */}
      <mesh geometry={plate} position={[0, 0.138, 0]} raycast={cast}>
        <meshPhysicalMaterial
          color="#d3d9e0"
          metalness={0.93}
          roughness={0.15}
          roughnessMap={brushedMap}
          bumpMap={brushedMap}
          bumpScale={0.0009}
          clearcoat={0.22}
          clearcoatRoughness={0.18}
        />
      </mesh>

      {/* Brushed silver-chrome baseplate + twist-lock D-ring latch */}
      <mesh geometry={plate} position={[0, -0.138, 0]} scale={[1, 0.55, 1]} raycast={cast}>
        <meshPhysicalMaterial
          color="#bec5cd"
          metalness={0.91}
          roughness={0.18}
          roughnessMap={brushedMap}
          clearcoat={0.18}
        />
      </mesh>

      {/* Ergonomic right-hand thumb bolster */}
      <mesh position={[-0.21, 0.095, -0.096]} rotation={[0, 0, -0.12]} raycast={cast}>
        <boxGeometry args={[0.075, 0.032, 0.022]} />
        <meshStandardMaterial color="#b8c0c8" metalness={0.88} roughness={0.2} />
      </mesh>

      {/* Optical brightline viewfinder window (recessed frame + multi-coated glass + condenser) */}
      <group position={[0.165, 0.138, 0.104]}>
        <mesh raycast={cast}>
          <boxGeometry args={[0.086, 0.056, 0.01]} />
          <meshStandardMaterial color="#3c434c" metalness={0.9} roughness={0.16} />
        </mesh>
        <mesh position={[0, 0, 0.0045]} raycast={cast}>
          <planeGeometry args={[0.07, 0.04]} />
          <meshPhysicalMaterial
            color="#0d2238"
            metalness={0.2}
            roughness={0.03}
            clearcoat={1}
            iridescence={0.75}
            iridescenceIOR={1.36}
          />
        </mesh>
      </group>

      {/* Frosted prismatic frame-line illuminator window */}
      <mesh position={[0.086, 0.138, 0.105]} raycast={cast}>
        <boxGeometry args={[0.032, 0.038, 0.008]} />
        <meshPhysicalMaterial
          color="#ece2ce"
          roughness={0.28}
          metalness={0.15}
          clearcoat={0.6}
        />
      </mesh>

      {/* Secondary rangefinder split-image patch window (warm amber coating) */}
      <group position={[0.022, 0.138, 0.105]}>
        <mesh raycast={cast}>
          <boxGeometry args={[0.046, 0.036, 0.008]} />
          <meshStandardMaterial color="#383e46" metalness={0.88} roughness={0.18} />
        </mesh>
        <mesh position={[0, 0, 0.0045]} raycast={cast}>
          <planeGeometry args={[0.034, 0.024]} />
          <meshPhysicalMaterial
            color="#261c10"
            emissive="#5c3d14"
            emissiveIntensity={0.22}
            roughness={0.04}
            clearcoat={1}
            iridescence={0.6}
          />
        </mesh>
      </group>

      {/* Front mechanical frame-preview lever & lens release button */}
      <group position={[0.158, -0.022, 0.106]} rotation={[0, 0, -0.35]}>
        <mesh raycast={cast}>
          <cylinderGeometry args={[0.015, 0.015, 0.01, 14]} />
          <meshStandardMaterial color="#c6cdd5" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0, -0.028, 0.002]} raycast={cast}>
          <boxGeometry args={[0.012, 0.046, 0.008]} />
          <meshStandardMaterial color="#d2d8e0" metalness={0.9} roughness={0.16} />
        </mesh>
      </group>
      <mesh position={[-0.148, -0.02, 0.106]} rotation={[Math.PI / 2, 0, 0]} raycast={cast}>
        <cylinderGeometry args={[0.014, 0.014, 0.01, 14]} />
        <meshStandardMaterial color="#c8cfd7" metalness={0.88} roughness={0.2} />
      </mesh>

      {/* Machined ISO hot-shoe rails + center flash sync contact */}
      <group position={[0.0, 0.168, -0.01]}>
        <mesh raycast={cast}>
          <boxGeometry args={[0.082, 0.01, 0.072]} />
          <meshStandardMaterial color="#aeb6bf" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[-0.036, 0.008, 0]} raycast={cast}>
          <boxGeometry args={[0.012, 0.008, 0.072]} />
          <meshStandardMaterial color="#dfe5ec" metalness={0.93} roughness={0.13} />
        </mesh>
        <mesh position={[0.036, 0.008, 0]} raycast={cast}>
          <boxGeometry args={[0.012, 0.008, 0.072]} />
          <meshStandardMaterial color="#dfe5ec" metalness={0.93} roughness={0.13} />
        </mesh>
        <mesh position={[0, 0.006, 0.004]} raycast={cast}>
          <cylinderGeometry args={[0.01, 0.01, 0.004, 12]} />
          <meshStandardMaterial color="#d4a024" metalness={0.88} roughness={0.2} />
        </mesh>
      </group>

      {/* Knurled shutter-speed dial + engraved speed cap (`1000..B..A`) */}
      <group position={[-0.118, 0.175, 0.012]}>
        <mesh raycast={cast}>
          <cylinderGeometry args={[0.052, 0.052, 0.03, segs]} />
          <meshStandardMaterial
            color="#c8cfd6"
            metalness={0.9}
            roughness={0.22}
            bumpMap={knurlMap}
            bumpScale={0.0045}
          />
        </mesh>
        <mesh position={[0, 0.0155, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={cast}>
          <circleGeometry args={[0.049, segs]} />
          <meshStandardMaterial map={shutterDialTex} metalness={0.65} roughness={0.24} />
        </mesh>
      </group>

      {/* Shutter collar + power switch + concave machined brass soft-release button */}
      <group position={[-0.202, 0.176, 0.036]}>
        <mesh raycast={cast}>
          <cylinderGeometry args={[0.035, 0.038, 0.024, segs]} />
          <meshStandardMaterial color="#cfd5dc" metalness={0.9} roughness={0.18} />
        </mesh>
        <mesh position={[0.024, -0.004, 0.018]} rotation={[0, -0.5, 0]} raycast={cast}>
          <boxGeometry args={[0.028, 0.008, 0.012]} />
          <meshStandardMaterial color="#bfc6ce" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.018, 0]} raycast={cast}>
          <cylinderGeometry args={[0.02, 0.015, 0.014, 18]} />
          <meshPhysicalMaterial
            color="#dfb034"
            metalness={0.9}
            roughness={0.15}
            clearcoat={0.35}
          />
        </mesh>
      </group>

      {/* Left knurled ISO dial */}
      <mesh position={[0.192, 0.174, 0.01]} raycast={cast}>
        <cylinderGeometry args={[0.041, 0.041, 0.027, segs]} />
        <meshStandardMaterial
          color="#c6cdd4"
          metalness={0.9}
          roughness={0.22}
          bumpMap={knurlMap}
          bumpScale={0.004}
        />
      </mesh>

      {/* Stainless strap lugs */}
      {([-1, 1] as const).map((side) => (
        <mesh key={side} position={[side * 0.268, 0.075, 0]} rotation={[0, 0, Math.PI / 2]} raycast={cast}>
          <cylinderGeometry args={[0.013, 0.013, 0.028, 12]} />
          <meshStandardMaterial color="#d6dde4" metalness={0.92} roughness={0.15} />
        </mesh>
      ))}

      {/* Glossy crimson enamel Leica medallion */}
      <mesh position={[0.142, 0.058, 0.106]} rotation={[Math.PI / 2, 0, 0]} raycast={cast}>
        <cylinderGeometry args={[0.022, 0.022, 0.009, 20]} />
        <meshPhysicalMaterial
          color="#c41e3a"
          emissive="#c41e3a"
          emissiveIntensity={active ? 0.52 : 0.26}
          roughness={0.14}
          metalness={0.18}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>

      {/* Rear sapphire-glass LCD monitor + menu button row + 4-way D-pad + rubber eyepiece */}
      <group position={[0, 0, -0.105]}>
        <mesh position={[0.015, -0.014, -0.002]} raycast={cast}>
          <boxGeometry args={[0.252, 0.166, 0.006]} />
          <meshStandardMaterial color="#181c22" metalness={0.6} roughness={0.35} />
        </mesh>
        <mesh position={[0.015, -0.014, -0.006]} rotation={[0, Math.PI, 0]} raycast={cast}>
          <planeGeometry args={[0.236, 0.15]} />
          <meshPhysicalMaterial
            color="#070c12"
            metalness={0.35}
            roughness={0.05}
            clearcoat={1}
            clearcoatRoughness={0.04}
          />
        </mesh>
        {/* Left trio of tactile menu buttons (`PLAY`, `FN`, `MENU`) */}
        {[0.042, -0.014, -0.07].map((by) => (
          <mesh key={by} position={[0.166, by, -0.004]} rotation={[Math.PI / 2, 0, 0]} raycast={cast}>
            <cylinderGeometry args={[0.011, 0.011, 0.008, 12]} />
            <meshStandardMaterial color="#2a3038" metalness={0.7} roughness={0.3} />
          </mesh>
        ))}
        {/* Right directional thumb pad */}
        <mesh position={[-0.162, -0.022, -0.004]} rotation={[Math.PI / 2, 0, 0]} raycast={cast}>
          <cylinderGeometry args={[0.032, 0.032, 0.008, 18]} />
          <meshStandardMaterial color="#252a32" metalness={0.72} roughness={0.28} />
        </mesh>
        {/* Viewfinder rubberized eyepiece */}
        <mesh position={[0.165, 0.136, -0.005]} raycast={cast}>
          <torusGeometry args={[0.024, 0.007, 10, 20]} />
          <meshStandardMaterial color="#14171c" roughness={0.72} metalness={0.15} />
        </mesh>
      </group>

      {/* Lathe-profiled Summilux prime lens + engraved scale barrel + physical multi-coated optics */}
      <group position={[-0.015, -0.008, 0.1]}>
        {/* Lathe-turned chrome bayonet mount flange & red alignment jewel */}
        <mesh geometry={mountLathe} raycast={cast}>
          <meshPhysicalMaterial
            color="#d4dbe3"
            metalness={0.94}
            roughness={0.13}
            clearcoat={0.25}
          />
        </mesh>
        <mesh position={[0.098, 0.072, 0.024]} raycast={cast}>
          <sphereGeometry args={[0.0075, 10, 10]} />
          <meshBasicMaterial color="#e8243c" toneMapped={false} />
        </mesh>

        {/* Engraved distance & f-stop scale barrel (`1.4..16`, `0.7..∞`) */}
        <mesh position={[0, 0, 0.132]} rotation={[Math.PI / 2, 0, 0]} raycast={cast}>
          <cylinderGeometry args={[0.099, 0.108, 0.176, segs, 1, true]} />
          <meshStandardMaterial
            map={lensScaleTex}
            bumpMap={knurlMap}
            bumpScale={0.0022}
            metalness={0.76}
            roughness={0.26}
          />
        </mesh>

        {/* Solid dark inner barrel core behind open-ended scale sleeve */}
        <mesh position={[0, 0, 0.13]} rotation={[Math.PI / 2, 0, 0]} raycast={cast}>
          <cylinderGeometry args={[0.096, 0.105, 0.174, segs]} />
          <meshStandardMaterial color="#151920" metalness={0.85} roughness={0.24} />
        </mesh>

        {/* Ergonomic crescent focus tab underneath */}
        <mesh position={[-0.074, -0.088, 0.074]} rotation={[0, 0, -0.65]} raycast={cast}>
          <boxGeometry args={[0.026, 0.044, 0.026]} />
          <meshStandardMaterial color="#252b34" metalness={0.84} roughness={0.24} />
        </mesh>

        {/* Luminous anodized accent ring */}
        <mesh position={[0, 0, 0.112]} raycast={cast}>
          <torusGeometry args={[0.105, 0.0075, 10, segs]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={emit}
            metalness={0.78}
            roughness={0.18}
            toneMapped={false}
          />
        </mesh>

        {/* Lathe-turned stepped front baffle & filter ring + brass retaining ring */}
        <mesh geometry={baffleLathe} raycast={cast}>
          <meshStandardMaterial color="#161a22" metalness={0.88} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, 0.238]} raycast={cast}>
          <torusGeometry args={[0.091, 0.0065, 10, segs]} />
          <meshPhysicalMaterial color="#dca828" metalness={0.92} roughness={0.16} clearcoat={0.3} />
        </mesh>

        {/* Deep matte-black optical light trap chamber */}
        <mesh position={[0, 0, 0.214]} raycast={cast}>
          <circleGeometry args={[0.084, segs]} />
          <meshStandardMaterial color="#030508" roughness={0.92} metalness={0.05} side={DoubleSide} />
        </mesh>

        {/* Inner rear magenta/amber-coated doublet element (visible through front element) */}
        <mesh position={[0, 0, 0.22]} scale={[1, 1, 0.18]} raycast={cast}>
          <sphereGeometry args={[0.072, segs, 10, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
          <meshPhysicalMaterial
            color="#1c0d24"
            emissive="#3a1434"
            emissiveIntensity={0.24}
            metalness={0.15}
            roughness={0.04}
            clearcoat={1}
            iridescence={0.9}
            iridescenceIOR={1.45}
            transparent
            opacity={0.72}
          />
        </mesh>

        {/* 9-blade curved overlapping iris diaphragm (responds dynamically to f-stop!) */}
        {studio && (
          <group position={[0, 0, 0.228]}>
            <mesh raycast={cast}>
              <ringGeometry args={[apertureRadius, 0.083, segs]} />
              <meshStandardMaterial color="#11151c" metalness={0.68} roughness={0.36} />
            </mesh>
            {BLADE_ANGLES.map((angle) => {
              const r = apertureRadius + 0.015;
              const bladePivot = angle + 0.42 + (1 - open) * 0.36;
              return (
                <mesh
                  key={angle}
                  geometry={bladeGeo}
                  position={[Math.cos(angle) * r, Math.sin(angle) * r, 0.001]}
                  rotation={[0, 0, bladePivot]}
                  raycast={cast}
                >
                  <meshStandardMaterial color="#232a35" metalness={0.8} roughness={0.26} />
                </mesh>
              );
            })}
          </group>
        )}

        {/* Curved front meniscus lens element with thin-film anti-reflective iridescence */}
        <mesh position={[0, 0, 0.233]} scale={[1, 1, 0.25]} raycast={cast}>
          <sphereGeometry args={[0.082, segs, 14, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
          <meshPhysicalMaterial
            color="#091a28"
            emissive="#0f3448"
            emissiveIntensity={0.2}
            metalness={0.15}
            roughness={0.025}
            ior={1.62}
            reflectivity={1}
            clearcoat={1}
            clearcoatRoughness={0.02}
            iridescence={0.92}
            iridescenceIOR={1.38}
            envMapIntensity={1.8}
            transparent
            opacity={studio ? 0.54 : 0.82}
          />
        </mesh>

        {/* Primary tungsten & secondary cyan optical doublet catchlights */}
        <mesh position={[-0.027, 0.029, 0.253]} raycast={cast}>
          <sphereGeometry args={[0.0105, 10, 10]} />
          <meshBasicMaterial color="#fff9ef" toneMapped={false} />
        </mesh>
        <mesh position={[0.024, -0.022, 0.246]} raycast={cast}>
          <sphereGeometry args={[0.006, 8, 8]} />
          <meshBasicMaterial color="#7ce2ff" transparent opacity={0.82} toneMapped={false} />
        </mesh>
        <mesh position={[0.014, -0.013, 0.238]} raycast={cast}>
          <sphereGeometry args={[0.004, 8, 8]} />
          <meshBasicMaterial color="#ff8ad4" transparent opacity={0.7} toneMapped={false} />
        </mesh>
      </group>

      {lit && (
        <>
          <pointLight position={[0.6, 0.6, 0.9]} intensity={1.25} distance={2.6} color="#fff4e4" />
          <pointLight position={[-0.6, 0.25, -0.45]} intensity={0.5} distance={2.0} color="#8aa8d8" />
        </>
      )}
      {glow && (
        <GlowSprite
          color={color}
          scale={(active ? 1.35 : 0.9) * (0.7 + luminosity * 0.45)}
          opacity={0.22 + luminosity * 0.2}
        />
      )}
    </group>
  );
}
