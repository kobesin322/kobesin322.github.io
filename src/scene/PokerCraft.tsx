import { useMemo } from "react";
import {
  CanvasTexture,
  ExtrudeGeometry,
  LatheGeometry,
  SRGBColorSpace,
  Shape,
  Vector2,
} from "three";
import { glowIntensity } from "../lib/color";
import { skipRaycast } from "../lib/skipRaycast";
import { GlowSprite } from "./GlowSprite";
import { getKnurlBumpMap } from "./pbrTextures";

type Cast = typeof skipRaycast | undefined;

export type Suit = "hearts" | "diamonds" | "spades" | "clubs";
export type CardRank = "A" | "K" | "Q" | "J" | "T" | "4";

type Props = {
  color: string;
  luminosity: number;
  active: boolean;
  lit?: boolean;
  glow?: boolean;
  /** Extra chip edge spots & inlays in the felt interior. */
  detail?: "star" | "table";
};

export const CARD_W = 0.225;
export const CARD_H = 0.318;
export const CARD_D = 0.009;
const HEART_RED = "#c41e2e";
const SPADE_INK = "#161b24";
const GOLD = "#c89e48";

let sharedCardGeo: ExtrudeGeometry | null = null;
let sharedHeartGeo: ExtrudeGeometry | null = null;
let sharedCrownGeo: ExtrudeGeometry | null = null;
let sharedChipLatheTable: LatheGeometry | null = null;
let sharedChipLatheStar: LatheGeometry | null = null;
let sharedCardBackTex: CanvasTexture | null = null;
const faceTextureCache: Record<string, CanvasTexture> = {};
const chipInlayCache: Record<string, CanvasTexture> = {};

export function getCardGeometry(): ExtrudeGeometry {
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
    curveSegments: 8,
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

/** 3D sculpted 3-spire royal gold crown relief for the King of Hearts hero card. */
function getCrownGeometry(): ExtrudeGeometry {
  if (sharedCrownGeo) return sharedCrownGeo;
  const s = new Shape();
  s.moveTo(-0.028, -0.013);
  s.lineTo(0.028, -0.013);
  s.lineTo(0.034, 0.011);
  s.lineTo(0.013, -0.002);
  s.lineTo(0, 0.018);
  s.lineTo(-0.013, -0.002);
  s.lineTo(-0.034, 0.011);
  s.closePath();

  const geo = new ExtrudeGeometry(s, {
    depth: 0.0032,
    bevelEnabled: true,
    bevelThickness: 0.0014,
    bevelSize: 0.0012,
    bevelSegments: 2,
  });
  sharedCrownGeo = geo;
  return geo;
}

/**
 * Revolved casino tournament clay chip profile:
 * chamfered outer rim, raised mold shoulder, and recessed center inlay well.
 */
function getChipLatheGeometry(segs: number): LatheGeometry {
  const isTable = segs >= 24;
  if (isTable && sharedChipLatheTable) return sharedChipLatheTable;
  if (!isTable && sharedChipLatheStar) return sharedChipLatheStar;

  const h = 0.023;
  const pts = [
    new Vector2(0.0, -h),
    new Vector2(0.208, -h),
    new Vector2(0.22, -h + 0.006),
    new Vector2(0.22, h - 0.006),
    new Vector2(0.208, h),
    new Vector2(0.158, h),
    new Vector2(0.15, h - 0.0035),
    new Vector2(0.0, h - 0.0035),
  ];
  const geo = new LatheGeometry(pts, isTable ? 36 : 18);
  if (isTable) sharedChipLatheTable = geo;
  else sharedChipLatheStar = geo;
  return geo;
}

function drawSuitPip(
  ctx: CanvasRenderingContext2D,
  suit: Suit,
  cx: number,
  cy: number,
  size: number,
  fill: string,
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size, size);
  ctx.fillStyle = fill;

  if (suit === "hearts") {
    ctx.beginPath();
    ctx.moveTo(0, 0.52);
    ctx.bezierCurveTo(0.14, 0.32, 0.48, 0.06, 0.48, -0.22);
    ctx.bezierCurveTo(0.48, -0.46, 0.26, -0.54, 0.12, -0.44);
    ctx.bezierCurveTo(0.04, -0.38, 0.01, -0.3, 0, -0.23);
    ctx.bezierCurveTo(-0.01, -0.3, -0.04, -0.38, -0.12, -0.44);
    ctx.bezierCurveTo(-0.26, -0.54, -0.48, -0.46, -0.48, -0.22);
    ctx.bezierCurveTo(-0.48, 0.06, -0.14, 0.32, 0, 0.52);
    ctx.closePath();
    ctx.fill();
  } else if (suit === "diamonds") {
    ctx.beginPath();
    ctx.moveTo(0, -0.54);
    ctx.quadraticCurveTo(0.18, -0.18, 0.44, 0);
    ctx.quadraticCurveTo(0.18, 0.18, 0, 0.54);
    ctx.quadraticCurveTo(-0.18, 0.18, -0.44, 0);
    ctx.quadraticCurveTo(-0.18, -0.18, 0, -0.54);
    ctx.closePath();
    ctx.fill();
  } else if (suit === "spades") {
    ctx.beginPath();
    ctx.moveTo(0, -0.52);
    ctx.bezierCurveTo(0.16, -0.3, 0.48, -0.04, 0.46, 0.2);
    ctx.bezierCurveTo(0.45, 0.4, 0.24, 0.44, 0.1, 0.3);
    ctx.lineTo(0.16, 0.52);
    ctx.lineTo(-0.16, 0.52);
    ctx.lineTo(-0.1, 0.3);
    ctx.bezierCurveTo(-0.24, 0.44, -0.45, 0.4, -0.46, 0.2);
    ctx.bezierCurveTo(-0.48, -0.04, -0.16, -0.3, 0, -0.52);
    ctx.closePath();
    ctx.fill();
  } else {
    for (const [ox, oy] of [
      [0, -0.24],
      [-0.23, 0.1],
      [0.23, 0.1],
    ]) {
      ctx.beginPath();
      ctx.arc(ox, oy, 0.23, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.moveTo(0, 0.05);
    ctx.lineTo(0.16, 0.52);
    ctx.lineTo(-0.16, 0.52);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawCrown(ctx: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, jewel: string) {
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

  ctx.fillStyle = "#8a6723";
  ctx.fillRect(-w * 0.44, h * 0.28, w * 0.88, h * 0.18);
  for (const x of [-w * 0.5, 0, w * 0.5]) {
    ctx.beginPath();
    ctx.arc(x, x === 0 ? -h * 0.52 : -h * 0.26, 7, 0, Math.PI * 2);
    ctx.fillStyle = jewel;
    ctx.fill();
  }
  ctx.restore();
}

/** Ornate crimson & gold diamond-lattice guilloché casino card-back texture. */
export function getCardBackTexture(): CanvasTexture {
  if (sharedCardBackTex) return sharedCardBackTex;
  const w = 256;
  const h = 360;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#fbf7ef";
  ctx.fillRect(0, 0, w, h);

  const m = 16;
  ctx.fillStyle = "#69111e";
  ctx.fillRect(m, m, w - m * 2, h - m * 2);

  ctx.save();
  ctx.beginPath();
  ctx.rect(m + 6, m + 6, w - (m + 6) * 2, h - (m + 6) * 2);
  ctx.clip();
  ctx.strokeStyle = "rgba(220, 180, 98, 0.38)";
  ctx.lineWidth = 1.5;
  const step = 16;
  for (let x = -h; x < w + h; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + h, h);
    ctx.moveTo(x + h, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "#d8b05c";
  ctx.lineWidth = 3;
  ctx.strokeRect(m + 4, m + 4, w - (m + 4) * 2, h - (m + 4) * 2);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(m + 11, m + 11, w - (m + 11) * 2, h - (m + 11) * 2);

  ctx.beginPath();
  ctx.arc(w / 2, h / 2, 46, 0, Math.PI * 2);
  ctx.fillStyle = "#4d0c16";
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.stroke();
  drawSuitPip(ctx, "diamonds", w / 2, h / 2, 36, "#d8b05c");

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  sharedCardBackTex = tex;
  return tex;
}

export function getCardFaceTexture(rank: CardRank, suit: Suit, embossedCenter = false): CanvasTexture {
  const key = `${rank}:${suit}:${embossedCenter ? 1 : 0}`;
  const cached = faceTextureCache[key];
  if (cached) return cached;

  const w = 512;
  const h = 720;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;
  const ink = suit === "hearts" || suit === "diamonds" ? HEART_RED : SPADE_INK;
  const label = rank === "T" ? "10" : rank;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, "#fcfaf4");
  bg.addColorStop(1, "#eee6d6");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "rgba(185, 146, 70, 0.44)";
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const drawIndex = () => {
    ctx.fillStyle = ink;
    ctx.font = `700 ${label === "10" ? 68 : 84}px Georgia, "Times New Roman", serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 76, 90);
    drawSuitPip(ctx, suit, 76, 158, 50, ink);
  };

  drawIndex();
  ctx.save();
  ctx.translate(w, h);
  ctx.rotate(Math.PI);
  drawIndex();
  ctx.restore();

  if (rank === "A") {
    ctx.strokeStyle = "rgba(185, 146, 70, 0.4)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 138, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, 150, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    drawSuitPip(
      ctx,
      suit,
      w / 2,
      h / 2,
      195,
      embossedCenter ? "rgba(196, 30, 46, 0.14)" : ink,
    );
  } else if (rank === "K" || rank === "Q" || rank === "J") {
    ctx.strokeStyle = "rgba(185, 146, 70, 0.68)";
    ctx.lineWidth = 4;
    ctx.strokeRect(118, 118, w - 236, h - 236);
    ctx.strokeStyle = "rgba(185, 146, 70, 0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(128, 128, w - 256, h - 256);

    if (!embossedCenter || rank !== "K") {
      drawCrown(ctx, w / 2, 206, 132, 74, ink);
    }
    ctx.save();
    ctx.translate(w, h);
    ctx.rotate(Math.PI);
    drawCrown(ctx, w / 2, 206, 132, 74, ink);
    ctx.restore();

    drawSuitPip(
      ctx,
      suit,
      w / 2,
      h / 2,
      148,
      embossedCenter ? "rgba(196, 30, 46, 0.14)" : ink,
    );
  } else if (rank === "T") {
    for (const y of [175, 295, 425, 545]) {
      drawSuitPip(ctx, suit, 178, y, 64, ink);
      drawSuitPip(ctx, suit, w - 178, y, 64, ink);
    }
    drawSuitPip(ctx, suit, w / 2, 235, 64, ink);
    drawSuitPip(ctx, suit, w / 2, 485, 64, ink);
  } else {
    for (const [px, py] of [
      [182, 196],
      [w - 182, 196],
      [182, h - 196],
      [w - 182, h - 196],
    ]) {
      drawSuitPip(ctx, suit, px, py, 74, ink);
    }
  }

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  faceTextureCache[key] = tex;
  return tex;
}

function getChipInlayTexture(denom: string, accent: string): CanvasTexture {
  const key = `${denom}:${accent}`;
  if (chipInlayCache[key]) return chipInlayCache[key];

  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const c = size / 2;

  const g = ctx.createRadialGradient(c - 16, c - 16, 8, c, c, c);
  g.addColorStop(0, "#fdf9ef");
  g.addColorStop(0.8, "#e8dec8");
  g.addColorStop(1, "#c4b28e");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(c, c, c - 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(c, c, c - 16, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "#b08a3a";
  ctx.setLineDash([8, 6]);
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(c, c, c - 31, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.fillStyle = "#161a20";
  ctx.font = '700 56px Georgia, "Times New Roman", serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(denom, c, c + 3);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.needsUpdate = true;
  chipInlayCache[key] = tex;
  return tex;
}

export function Chip({
  y,
  rotY,
  body,
  edge,
  segs,
  spots,
  denom,
  cast,
}: {
  y: number;
  rotY: number;
  body: string;
  edge: string;
  segs: number;
  spots: number;
  denom?: string;
  cast: Cast;
}) {
  const chipGeo = useMemo(() => getChipLatheGeometry(segs), [segs]);
  const knurlMap = useMemo(() => getKnurlBumpMap(), []);
  const inlayTex = useMemo(
    () => (denom ? getChipInlayTexture(denom, body) : null),
    [denom, body],
  );

  return (
    <group position={[0, y, 0]} rotation={[0, rotY, 0]}>
      {/* Lathe-turned tournament clay chip body with recessed inlay bowl & reeded micro-texture */}
      <mesh geometry={chipGeo} raycast={cast}>
        <meshPhysicalMaterial
          color={body}
          roughness={0.44}
          metalness={0.1}
          bumpMap={knurlMap}
          bumpScale={0.0014}
          clearcoat={0.15}
          clearcoatRoughness={0.45}
        />
      </mesh>
      {/* Metallic foil trim ring inside the recessed shoulder */}
      <mesh position={[0, 0.0205, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={cast}>
        <ringGeometry args={[0.118, 0.152, segs]} />
        <meshStandardMaterial color={edge} metalness={0.78} roughness={0.2} />
      </mesh>
      {/* Glossy laminated center denomination inlay */}
      {inlayTex && (
        <mesh position={[0, 0.0208, 0]} rotation={[-Math.PI / 2, 0, 0]} raycast={cast}>
          <circleGeometry args={[0.118, segs]} />
          <meshPhysicalMaterial
            map={inlayTex}
            roughness={0.22}
            metalness={0.08}
            clearcoat={0.65}
            clearcoatRoughness={0.15}
          />
        </mesh>
      )}
      {/* Molded dual-tone perimeter edge spots */}
      {Array.from({ length: spots }, (_, i) => {
        const a = (i / spots) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.214, 0, Math.sin(a) * 0.214]}
            rotation={[0, -a, 0]}
            raycast={cast}
          >
            <boxGeometry args={[0.036, 0.036, 0.015]} />
            <meshStandardMaterial
              color={i % 2 === 0 ? edge : "#f0ece0"}
              metalness={0.32}
              roughness={0.3}
            />
          </mesh>
        );
      })}
    </group>
  );
}

export function PlayingCard3D({
  rank,
  suit,
  position,
  rotation,
  embossedHeartScale,
  cast,
}: {
  rank: CardRank;
  suit: Suit;
  position: [number, number, number];
  rotation: [number, number, number];
  embossedHeartScale?: number;
  cast: Cast;
}) {
  const cardGeo = useMemo(() => getCardGeometry(), []);
  const heartGeo = useMemo(() => getHeartGeometry(), []);
  const crownGeo = useMemo(() => getCrownGeometry(), []);
  const embossed = typeof embossedHeartScale === "number" && suit === "hearts";
  const faceTex = useMemo(
    () => getCardFaceTexture(rank, suit, embossed),
    [rank, suit, embossed],
  );
  const backTex = useMemo(() => getCardBackTexture(), []);

  return (
    <group position={position} rotation={rotation}>
      {/* Rounded casino card core with warm ivory-gold beveled rim */}
      <mesh geometry={cardGeo} raycast={cast}>
        <meshPhysicalMaterial
          color="#efe7d6"
          roughness={0.38}
          metalness={0.14}
          clearcoat={0.35}
          clearcoatRoughness={0.25}
        />
      </mesh>
      {/* Clearcoated casino card face (+Z) */}
      <mesh position={[0, 0, CARD_D / 2 + 0.0022]} raycast={cast}>
        <planeGeometry args={[CARD_W - 0.012, CARD_H - 0.012]} />
        <meshPhysicalMaterial
          map={faceTex}
          roughness={0.34}
          metalness={0.04}
          clearcoat={0.48}
          clearcoatRoughness={0.22}
        />
      </mesh>
      {/* Ornate crimson & gold guilloché card back (-Z) */}
      <mesh position={[0, 0, -(CARD_D / 2 + 0.0022)]} rotation={[0, Math.PI, 0]} raycast={cast}>
        <planeGeometry args={[CARD_W - 0.012, CARD_H - 0.012]} />
        <meshPhysicalMaterial
          map={backTex}
          roughness={0.36}
          metalness={0.08}
          clearcoat={0.45}
          clearcoatRoughness={0.22}
        />
      </mesh>
      {/* Embossed 3D Bezier Heart pip on hero Ace/King */}
      {embossed && (
        <mesh
          geometry={heartGeo}
          position={[0, rank === "K" ? -0.012 : 0, CARD_D / 2 + 0.0028]}
          scale={embossedHeartScale}
          raycast={cast}
        >
          <meshPhysicalMaterial
            color={HEART_RED}
            roughness={0.18}
            metalness={0.22}
            clearcoat={0.85}
            clearcoatRoughness={0.1}
          />
        </mesh>
      )}
      {/* 3D Sculpted Gold Royal Crown Relief on King of Hearts */}
      {embossed && rank === "K" && (
        <mesh
          geometry={crownGeo}
          position={[0, 0.068, CARD_D / 2 + 0.0028]}
          raycast={cast}
        >
          <meshPhysicalMaterial
            color="#dfb24c"
            metalness={0.88}
            roughness={0.18}
            clearcoat={0.4}
          />
        </mesh>
      )}
    </group>
  );
}

/**
 * Compact starting hand in the constellation language: two Lathe-turned clay chips stacked,
 * Ace–King of hearts fanned cleanly with 3D Bezier heart & royal gold crown relief.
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
  const segs = table ? 32 : 16;
  const spots = table ? 10 : 8;
  const cast: Cast = skipRaycast;

  return (
    <group>
      <Chip
        y={0.023}
        rotY={0.14}
        body="#8a1c2c"
        edge={color}
        segs={segs}
        spots={spots}
        denom={table ? "500" : undefined}
        cast={cast}
      />
      <Chip
        y={0.07}
        rotY={-0.32}
        body="#16181c"
        edge={color}
        segs={segs}
        spots={spots}
        denom={table ? "1K" : undefined}
        cast={cast}
      />
      {/* Fanned Ace–King of Hearts with clean Z separation */}
      <group position={[0.0, 0.124, 0.015]} rotation={[-0.32, 0.16, 0]}>
        <PlayingCard3D
          rank="A"
          suit="hearts"
          position={[-0.072, 0.112, -0.014]}
          rotation={[0, -0.08, 0.14]}
          embossedHeartScale={1.08}
          cast={cast}
        />
        <PlayingCard3D
          rank="K"
          suit="hearts"
          position={[0.072, 0.118, 0.016]}
          rotation={[0.02, 0.08, -0.11]}
          embossedHeartScale={0.8}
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
