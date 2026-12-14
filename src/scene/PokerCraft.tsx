import { useMemo } from "react";
import { CanvasTexture, ExtrudeGeometry, SRGBColorSpace, Shape } from "three";
import { glowIntensity } from "../lib/color";
import { skipRaycast } from "../lib/skipRaycast";
import { GlowSprite } from "./GlowSprite";

type Cast = typeof skipRaycast | undefined;

type Props = {
  color: string;
  luminosity: number;
  active: boolean;
  lit?: boolean;
  glow?: boolean;
  /** Extra chip edge spots in the felt interior. */
  detail?: "star" | "table";
};

const CARD_W = 0.225;
const CARD_H = 0.318;
const CARD_D = 0.009;
const HEART_RED = "#c41e2e";
const GOLD = "#b99246";

let sharedCardGeo: ExtrudeGeometry | null = null;
let sharedHeartGeo: ExtrudeGeometry | null = null;
const faceTextureCache: Partial<Record<"A" | "K", CanvasTexture>> = {};

function getCardGeometry(): ExtrudeGeometry {
  if (sharedCardGeo) return sharedCardGeo;
  const hw = CARD_W / 2;
  const hh = CARD_H / 2;
  const r = 0.016;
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
    depth: CARD_D,
    bevelEnabled: true,
    bevelThickness: 0.0018,
    bevelSize: 0.0015,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.translate(0, 0, -CARD_D / 2);
  sharedCardGeo = geo;
  return geo;
}

/** True Bezier playing-card heart (pointy tip, symmetrical lobes, crisp cleft). */
function getHeartGeometry(): ExtrudeGeometry {
  if (sharedHeartGeo) return sharedHeartGeo;
  const s = new Shape();
  s.moveTo(0, -0.052);
  s.bezierCurveTo(0.014, -0.032, 0.048, -0.006, 0.048, 0.022);
  s.bezierCurveTo(0.048, 0.046, 0.026, 0.054, 0.012, 0.044);
  s.bezierCurveTo(0.004, 0.038, 0.001, 0.03, 0, 0.023);
  s.bezierCurveTo(-0.001, 0.03, -0.004, 0.038, -0.012, 0.044);
  s.bezierCurveTo(-0.026, 0.054, -0.048, 0.046, -0.048, 0.022);
  s.bezierCurveTo(-0.048, -0.006, -0.014, -0.032, 0, -0.052);

  const geo = new ExtrudeGeometry(s, {
    depth: 0.0045,
    bevelEnabled: true,
    bevelThickness: 0.0022,
    bevelSize: 0.0018,
    bevelSegments: 3,
    curveSegments: 16,
  });
  sharedHeartGeo = geo;
  return geo;
}

function drawCanvasHeart(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size, size);
  ctx.beginPath();
  ctx.moveTo(0, 0.52);
  ctx.bezierCurveTo(0.14, 0.32, 0.48, 0.06, 0.48, -0.22);
  ctx.bezierCurveTo(0.48, -0.46, 0.26, -0.54, 0.12, -0.44);
  ctx.bezierCurveTo(0.04, -0.38, 0.01, -0.3, 0, -0.23);
  ctx.bezierCurveTo(-0.01, -0.3, -0.04, -0.38, -0.12, -0.44);
  ctx.bezierCurveTo(-0.26, -0.54, -0.48, -0.46, -0.48, -0.22);
  ctx.bezierCurveTo(-0.48, 0.06, -0.14, 0.32, 0, 0.52);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.moveTo(-w * 0.44, h * 0.45);
  ctx.lineTo(-w * 0.5, -h * 0.22);
  ctx.lineTo(-w * 0.18, h * 0.08);
  ctx.lineTo(0, -h * 0.48);
  ctx.lineTo(w * 0.18, h * 0.08);
  ctx.lineTo(w * 0.5, -h * 0.22);
  ctx.lineTo(w * 0.44, h * 0.45);
  ctx.closePath();
  ctx.fillStyle = GOLD;
  ctx.fill();
  ctx.strokeStyle = "#7a5b1e";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Base band + jewels
  ctx.fillStyle = "#8a6723";
  ctx.fillRect(-w * 0.44, h * 0.28, w * 0.88, h * 0.18);
  for (const x of [-w * 0.5, 0, w * 0.5]) {
    ctx.beginPath();
    ctx.arc(x, x === 0 ? -h * 0.52 : -h * 0.26, 7, 0, Math.PI * 2);
    ctx.fillStyle = HEART_RED;
    ctx.fill();
  }
  ctx.restore();
}

function getCardFaceTexture(rank: "A" | "K"): CanvasTexture {
  const cached = faceTextureCache[rank];
  if (cached) return cached;

  const w = 512;
  const h = 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Warm ivory casino card stock
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#fbf8f1");
  bg.addColorStop(1, "#efe8da");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle inner card border
  ctx.strokeStyle = "rgba(185, 146, 70, 0.42)";
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  // Corner indices (top-left + inverted bottom-right)
  const drawIndex = () => {
    ctx.fillStyle = HEART_RED;
    ctx.font = '700 84px Georgia, "Times New Roman", serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(rank, 76, 90);
    drawCanvasHeart(ctx, 76, 158, 52, HEART_RED);
  };

  drawIndex();
  ctx.save();
  ctx.translate(w, h);
  ctx.rotate(Math.PI);
  drawIndex();
  ctx.restore();

  if (rank === "A") {
    // Subtle diamond/gold medallion behind the 3D embossed Ace heart
    ctx.save();
    ctx.strokeStyle = "rgba(185, 146, 70, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 138, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    drawCanvasHeart(ctx, w / 2, h / 2, 195, "rgba(196, 30, 46, 0.14)");
  } else {
    // Classic court frame for King of Hearts
    ctx.strokeStyle = "rgba(185, 146, 70, 0.65)";
    ctx.lineWidth = 4;
    ctx.strokeRect(118, 118, w - 236, h - 236);
    ctx.strokeStyle = "rgba(196, 30, 46, 0.25)";
    ctx.lineWidth = 2;
    ctx.strokeRect(128, 128, w - 256, h - 256);

    // Top crown + inverted bottom crown
    drawCrown(ctx, w / 2, 206, 132, 74);
    ctx.save();
    ctx.translate(w, h);
    ctx.rotate(Math.PI);
    drawCrown(ctx, w / 2, 206, 132, 74);
    ctx.restore();

    drawCanvasHeart(ctx, w / 2, h / 2, 150, "rgba(196, 30, 46, 0.14)");
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  faceTextureCache[rank] = tex;
  return tex;
}

function Chip({
  y,
  rotY,
  body,
  edge,
  segs,
  spots,
  cast,
}: {
  y: number;
  rotY: number;
  body: string;
  edge: string;
  segs: number;
  spots: number;
  cast: Cast;
}) {
  return (
    <group position={[0, y, 0]} rotation={[0, rotY, 0]}>
      <mesh raycast={cast}>
        <cylinderGeometry args={[0.22, 0.22, 0.046, segs]} />
        <meshStandardMaterial color={body} roughness={0.48} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.024, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={cast}>
        <ringGeometry args={[0.078, 0.15, segs]} />
        <meshStandardMaterial color={edge} metalness={0.62} roughness={0.26} />
      </mesh>
      {Array.from({ length: spots }, (_, i) => {
        const a = (i / spots) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.216, 0, Math.sin(a) * 0.216]}
            rotation={[0, -a, 0]}
            raycast={cast}
          >
            <boxGeometry args={[0.038, 0.048, 0.016]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? edge : "#eceadf"}
              metalness={0.35}
              roughness={0.32}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function HeartCard({
  rank,
  position,
  rotation,
  heartScale,
  cast,
}: {
  rank: "A" | "K";
  position: [number, number, number];
  rotation: [number, number, number];
  heartScale: number;
  cast: Cast;
}) {
  const cardGeo = useMemo(() => getCardGeometry(), []);
  const heartGeo = useMemo(() => getHeartGeometry(), []);
  const faceTex = useMemo(() => getCardFaceTexture(rank), [rank]);

  return (
    <group position={position} rotation={rotation}>
      {/* Rounded casino card body */}
      <mesh geometry={cardGeo} raycast={cast}>
        <meshStandardMaterial color="#f5efe3" roughness={0.5} metalness={0.05} />
      </mesh>
      {/* Baked high-res card face */}
      <mesh position={[0, 0, CARD_D / 2 + 0.0022]} raycast={cast}>
        <planeGeometry args={[CARD_W - 0.012, CARD_H - 0.012]} />
        <meshStandardMaterial map={faceTex} roughness={0.48} metalness={0.04} />
      </mesh>
      {/* Embossed 3D Bezier Heart pip */}
      <mesh
        geometry={heartGeo}
        position={[0, 0, CARD_D / 2 + 0.0028]}
        scale={heartScale}
        raycast={cast}
      >
        <meshStandardMaterial color={HEART_RED} roughness={0.24} metalness={0.18} />
      </mesh>
    </group>
  );
}

/**
 * Compact starting hand in the constellation language: two chips stacked,
 * Ace–King of hearts fanned cleanly with zero overlap clipping.
 */
export function PokerCraft({
  color,
  luminosity,
  active,
  lit = false,
  glow = true,
  detail = "star",
}: Props) {
  const emit = glowIntensity(luminosity, active) * 0.18;
  const table = detail === "table";
  const segs = table ? 24 : 12;
  const spots = table ? 10 : 8;
  const cast: Cast = skipRaycast;

  return (
    <group>
      <Chip y={0.023} rotY={0.14} body="#8a1c2c" edge={color} segs={segs} spots={spots} cast={cast} />
      <Chip y={0.072} rotY={-0.32} body="#16181c" edge={color} segs={segs} spots={spots} cast={cast} />
      {/* Fanned Ace–King of Hearts with clean Z separation */}
      <group position={[0.0, 0.125, 0.015]} rotation={[-0.32, 0.16, 0]}>
        <HeartCard
          rank="A"
          position={[-0.072, 0.112, -0.014]}
          rotation={[0, -0.08, 0.14]}
          heartScale={1.08}
          cast={cast}
        />
        <HeartCard
          rank="K"
          position={[0.072, 0.118, 0.016]}
          rotation={[0.02, 0.08, -0.11]}
          heartScale={0.82}
          cast={cast}
        />
      </group>
      <mesh position={[0.02, 0.05, 0.03]} raycast={cast}>
        <sphereGeometry args={[0.022, 8, 8]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={emit}
          metalness={0.45}
          roughness={0.28}
          toneMapped={false}
        />
      </mesh>
      {lit && (
        <>
          <pointLight position={[0.5, 0.55, 0.7]} intensity={0.95} distance={2.2} color="#fff4e4" />
          <pointLight position={[-0.45, 0.25, -0.35]} intensity={0.4} distance={1.6} color="#8ee0b0" />
        </>
      )}
      {glow && (
        <GlowSprite
          color={color}
          scale={(active ? 1.32 : 0.88) * (0.7 + luminosity * 0.45)}
          opacity={0.2 + luminosity * 0.2}
        />
      )}
    </group>
  );
}
