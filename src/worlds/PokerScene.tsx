import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { CameraControls, Environment, Html, Lightformer, Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import type CameraControlsImpl from "camera-controls";
import { CanvasTexture, SRGBColorSpace, type Group } from "three";
import { skipRaycast } from "../lib/skipRaycast";
import { getContactShadowTexture, getLeatherGrainMap } from "../scene/pbrTextures";
import { Chip, PlayingCard3D, PokerCraft, type CardRank, type Suit } from "../scene/PokerCraft";

let sharedFeltTex: CanvasTexture | null = null;
let sharedDealerTex: CanvasTexture | null = null;

/** Procedural casino speed-cloth felt with gold betting ring & subtle center diamond rosette. */
function getFeltTexture(): CanvasTexture {
  if (sharedFeltTex) return sharedFeltTex;
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;

  const grad = ctx.createRadialGradient(c, c, 24, c, c, c);
  grad.addColorStop(0, "#1c744a");
  grad.addColorStop(0.68, "#125033");
  grad.addColorStop(1, "#0a3220");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i += 1) {
    const x = (i * 97) % size;
    const y = (i * 151) % size;
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.03)" : "rgba(0,0,0,0.04)";
    ctx.fillRect(x, y, 2, 2);
  }

  // Gold casino betting line + inner filigree ring
  ctx.strokeStyle = "rgba(222, 182, 96, 0.76)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c, c, 178, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(222, 182, 96, 0.3)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(c, c, 168, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sharedFeltTex = tex;
  return tex;
}

function getDealerButtonTexture(): CanvasTexture {
  if (sharedDealerTex) return sharedDealerTex;
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;

  const g = ctx.createRadialGradient(c - 18, c - 18, 8, c, c, c);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.75, "#efe8d8");
  g.addColorStop(1, "#c8bea8");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c - 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#b8903c";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(c, c, c - 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = "#161a20";
  ctx.font = '700 42px Georgia, "Times New Roman", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("DEALER", c, c + 2);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  sharedDealerTex = tex;
  return tex;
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

function FeltCamera({ reduceMotion }: { reduceMotion: boolean }) {
  const controls = useRef<CameraControlsImpl>(null);
  const idle = useRef(true);

  useLayoutEffect(() => {
    const rig = controls.current;
    if (!rig) return;
    void rig.setLookAt(2.6, 1.85, 3.55, 0.04, 0.82, 0.22, false);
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

const CUP_ANGLES = [0, 1, 2, 3, 4, 5].map((i) => (i / 6) * Math.PI * 2 + 0.35);

/** High-roller padded leather bolster, piano-lacquer mahogany apron, wool sheen felt, and hero dais. */
function CasinoTable() {
  const feltTex = useMemo(() => getFeltTexture(), []);
  const dealerTex = useMemo(() => getDealerButtonTexture(), []);
  const leatherMap = useMemo(() => getLeatherGrainMap(), []);

  return (
    <group>
      {/* Surrounding dark lounge floor + emerald perimeter halo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <circleGeometry args={[6.8, 48]} />
        <meshStandardMaterial color="#081a12" roughness={0.9} metalness={0.08} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0]} raycast={skipRaycast}>
        <ringGeometry args={[5.15, 5.34, 64]} />
        <meshStandardMaterial
          color="#7ee0a8"
          emissive="#7ee0a8"
          emissiveIntensity={0.34}
          toneMapped={false}
        />
      </mesh>

      {/* Mahogany table pedestal base */}
      <mesh position={[0, 0.04, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[3.04, 3.16, 0.08, 64]} />
        <meshStandardMaterial color="#24140d" metalness={0.32} roughness={0.48} />
      </mesh>

      {/* Center woven emerald speed-cloth wool felt with physical grazing sheen */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.084, 0]} raycast={skipRaycast}>
        <circleGeometry args={[2.56, 64]} />
        <meshPhysicalMaterial
          map={feltTex}
          roughness={0.82}
          metalness={0.03}
          sheen={0.58}
          sheenRoughness={0.68}
          sheenColor="#64f0aa"
        />
      </mesh>

      {/* Center obsidian & brushed-gold hero display plinth grounding the 2.15x PokerCraft */}
      <ContactDisc position={[0, 0.086, -0.18]} radius={0.92} opacity={0.72} />
      <mesh position={[0, 0.14, -0.18]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.62, 0.72, 0.11, 48]} />
        <meshPhysicalMaterial
          color="#0e1c16"
          metalness={0.72}
          roughness={0.22}
          clearcoat={0.55}
        />
      </mesh>
      <mesh position={[0, 0.196, -0.18]} rotation={[Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[0.615, 0.011, 10, 48]} />
        <meshStandardMaterial color="#d8b058" metalness={0.9} roughness={0.18} />
      </mesh>

      {/* Piano-lacquered mahogany racetrack wood apron around the felt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.088, 0]} raycast={skipRaycast}>
        <ringGeometry args={[2.52, 2.88, 64]} />
        <meshPhysicalMaterial
          color="#3e2013"
          roughness={0.22}
          metalness={0.15}
          clearcoat={0.9}
          clearcoatRoughness={0.08}
        />
      </mesh>

      {/* Brushed-brass inner racetrack bezel */}
      <mesh position={[0, 0.094, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[2.52, 0.016, 10, 64]} />
        <meshStandardMaterial color="#d8b058" metalness={0.88} roughness={0.18} />
      </mesh>

      {/* Pebble-grain espresso-leather padded armrest rail */}
      <mesh position={[0, 0.19, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={skipRaycast}>
        <torusGeometry args={[2.96, 0.16, 20, 64]} />
        <meshPhysicalMaterial
          color="#1d120e"
          bumpMap={leatherMap}
          bumpScale={0.0055}
          roughnessMap={leatherMap}
          roughness={0.46}
          metalness={0.08}
          sheen={0.34}
          sheenRoughness={0.55}
          sheenColor="#4d342a"
        />
      </mesh>

      {/* 6 recessed brushed-brass drink coasters in the mahogany racetrack */}
      {CUP_ANGLES.map((a) => (
        <group key={a} position={[Math.cos(a) * 2.7, 0.092, Math.sin(a) * 2.7]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} raycast={skipRaycast}>
            <ringGeometry args={[0.075, 0.105, 24]} />
            <meshStandardMaterial color="#d4aa4e" metalness={0.9} roughness={0.18} />
          </mesh>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.002, 0]} raycast={skipRaycast}>
            <circleGeometry args={[0.075, 24]} />
            <meshStandardMaterial color="#120b08" metalness={0.5} roughness={0.35} />
          </mesh>
        </group>
      ))}

      {/* Acrylic clearcoated DEALER button puck + contact shadow on the felt */}
      <ContactDisc position={[-1.08, 0.086, 0.72]} radius={0.3} opacity={0.62} />
      <group position={[-1.08, 0.122, 0.72]} rotation={[0, 0.35, 0]}>
        <mesh raycast={skipRaycast}>
          <cylinderGeometry args={[0.21, 0.21, 0.065, 32]} />
          <meshPhysicalMaterial
            color="#f2ece0"
            roughness={0.18}
            metalness={0.08}
            clearcoat={0.95}
            clearcoatRoughness={0.05}
          />
        </mesh>
        <mesh position={[0, 0.0335, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={skipRaycast}>
          <circleGeometry args={[0.205, 32]} />
          <meshPhysicalMaterial
            map={dealerTex}
            roughness={0.16}
            metalness={0.06}
            clearcoat={0.95}
            clearcoatRoughness={0.05}
          />
        </mesh>
      </group>

      {/* Secondary high-roller chip stacks inside the betting ring + contact shadows */}
      <ContactDisc position={[1.18, 0.086, 0.52]} radius={0.32} opacity={0.65} />
      <group position={[1.18, 0.085, 0.52]} scale={1.05}>
        <Chip y={0.023} rotY={0.2} body="#1b4d3e" edge="#d4ad54" segs={28} spots={8} cast={skipRaycast} />
        <Chip y={0.07} rotY={0.55} body="#1b4d3e" edge="#d4ad54" segs={28} spots={8} cast={skipRaycast} />
        <Chip y={0.117} rotY={0.1} body="#8a1c2c" edge="#f2e6cf" segs={28} spots={8} denom="500" cast={skipRaycast} />
      </group>

      <ContactDisc position={[0.92, 0.086, 0.74]} radius={0.32} opacity={0.62} />
      <group position={[0.92, 0.085, 0.74]} scale={1.05}>
        <Chip y={0.023} rotY={-0.4} body="#16181c" edge="#7ee0a8" segs={28} spots={8} cast={skipRaycast} />
        <Chip y={0.07} rotY={0.15} body="#16181c" edge="#7ee0a8" segs={28} spots={8} denom="1K" cast={skipRaycast} />
      </group>
    </group>
  );
}

const FLOP_CARDS: { rank: CardRank; suit: Suit; x: number; rotZ: number }[] = [
  { rank: "Q", suit: "hearts", x: -0.58, rotZ: 0.03 },
  { rank: "T", suit: "diamonds", x: 0.0, rotZ: -0.015 },
  { rank: "4", suit: "spades", x: 0.58, rotZ: -0.04 },
];

/** Animated 3D community flop board (`Q♥ 10♦ 4♠` — Broadway royal draw + overcards filter). */
function FlopBoard({ dealt }: { dealt: boolean }) {
  const group = useRef<Group>(null);
  const progress = useRef(0);

  useFrame((_, delta) => {
    const target = dealt ? 1 : 0;
    if (Math.abs(target - progress.current) < 0.001) {
      progress.current = target;
    } else {
      progress.current += (target - progress.current) * Math.min(1, delta * 5.5);
    }
    if (group.current) {
      const p = progress.current;
      group.current.visible = p > 0.01;
      group.current.position.y = 0.105 + (1 - p) * 0.25;
      group.current.position.z = 1.02 + (1 - p) * 0.35;
      group.current.scale.setScalar(1.95 * (0.86 + p * 0.14));
    }
  });

  return (
    <group ref={group} position={[0, 0.105, 1.02]} scale={1.95} visible={false}>
      {FLOP_CARDS.map((card, i) => (
        <PlayingCard3D
          key={card.rank}
          rank={card.rank}
          suit={card.suit}
          position={[card.x * 0.48, i * 0.003, 0]}
          rotation={[-Math.PI / 2, 0, card.rotZ]}
          cast={skipRaycast}
        />
      ))}
    </group>
  );
}

type Props = {
  reduceMotion: boolean;
};

export function PokerScene({ reduceMotion }: Props) {
  const [flopDealt, setFlopDealt] = useState(false);

  return (
    <>
      <color attach="background" args={["#06140e"]} />
      <fog attach="fog" args={["#06140e", 7.5, 21]} />

      {/* Zero-download 64px casino lounge reflection cubemap (baked once on mount) */}
      <Environment resolution={64} frames={1}>
        <Lightformer form="rect" intensity={2.0} position={[0, 6, 3]} scale={[8, 3, 1]} color="#fff2dc" />
        <Lightformer form="rect" intensity={1.15} position={[-5, 3, 2]} scale={[5, 4, 1]} color="#7ee0a8" />
        <Lightformer form="rect" intensity={1.25} position={[5, 3, -2]} scale={[5, 4, 1]} color="#ffd27d" />
        <Lightformer form="ring" intensity={0.9} position={[0, 5, -4]} scale={5} color="#a4f0c4" />
      </Environment>

      <ambientLight intensity={0.2} />
      <hemisphereLight args={["#98e8b8", "#06140e", 0.36]} />
      <directionalLight position={[3.2, 5.2, 3.8]} intensity={1.18} color="#fff3e0" />
      <pointLight position={[1.2, 2.7, 2.0]} intensity={1.25} distance={6.5} color="#ffe2c2" />
      <pointLight position={[-1.5, 2.2, 1.2]} intensity={0.55} distance={6} color="#7ee0a8" />

      <CasinoTable />

      {/* Seated cleanly atop the center obsidian-and-gold table dais */}
      <group position={[0, 0.2, -0.18]} rotation={[0, -0.46, 0]} scale={2.15}>
        <PokerCraft color="#7ee0a8" luminosity={0.7} active lit glow={false} detail="table" />
      </group>

      <FlopBoard dealt={flopDealt} />

      <Html position={[0, 0.24, 1.92]} center zIndexRange={[40, 10]}>
        <button
          type="button"
          className={`iris-chip poker-chip${flopDealt ? " is-hot" : ""}`}
          onClick={() => setFlopDealt((prev) => !prev)}
        >
          {flopDealt ? "Reset preflop ↺" : "Deal the flop ↗"}
        </button>
      </Html>

      <Text
        position={[0, 2.18, 0.08]}
        fontSize={0.2}
        color="#ecf8ee"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.08}
        outlineWidth={0.008}
        outlineColor="#06140e"
        raycast={skipRaycast}
      >
        {flopDealt ? "THE BOARD IS A FILTER" : "OPEN THE HAND"}
      </Text>
      <Text
        position={[0, 1.96, 0.08]}
        fontSize={0.08}
        color="#7ee0a8"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.06}
        outlineWidth={0.005}
        outlineColor="#06140e"
        raycast={skipRaycast}
      >
        {flopDealt
          ? "A♥ K♥ ON Q♥ 10♦ 4♠ · ROYAL GUTSHOT + OVERCARDS · ORBIT"
          : "ACE–KING OF HEARTS · SIZING STACK · DEAL FLOP OR ORBIT"}
      </Text>

      <FitCamera />
      <FeltCamera reduceMotion={reduceMotion} />
    </>
  );
}
