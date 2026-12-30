import { useMemo, useRef, useState } from "react";
import { Html, Text } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { CanvasTexture, SRGBColorSpace, type Group } from "three";
import { skipRaycast } from "../lib/skipRaycast";
import { lockOrbit, useYDrag } from "./useYDrag";

export const F_STOPS = [1.4, 2, 2.8, 4, 5.6, 8, 11] as const;

export function fStopToIris(fStop: number) {
  const min = F_STOPS[0];
  const max = F_STOPS[F_STOPS.length - 1];
  const t = (Math.log(fStop) - Math.log(min)) / (Math.log(max) - Math.log(min));
  return 1 - Math.min(1, Math.max(0, t));
}

export function yToFStop(y: number, y0: number, y1: number) {
  const t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0)));
  const min = Math.log(F_STOPS[0]);
  const max = Math.log(F_STOPS[F_STOPS.length - 1]);
  return Math.exp(min + t * (max - min));
}

export function nextFStop(fStop: number) {
  const i = F_STOPS.findIndex((stop) => fStop < stop - 0.05);
  return F_STOPS[i === -1 ? 0 : i];
}

export function formatFStop(fStop: number) {
  if (fStop >= 9.5) return String(Math.round(fStop));
  return fStop.toFixed(1);
}

export function fStopToY(fStop: number, y0: number, y1: number) {
  const min = Math.log(F_STOPS[0]);
  const max = Math.log(F_STOPS[F_STOPS.length - 1]);
  const t = (Math.log(fStop) - min) / (max - min);
  return y0 + t * (y1 - y0);
}

type Props = {
  fStop: number;
  y0: number;
  y1: number;
  position: [number, number, number];
  onChange: (fStop: number) => void;
};

/** Machined vertical f-stop column with graduated stop ticks and anodized crimson aperture dial. */
export function ApertureControl({ fStop, y0, y1, position, onChange }: Props) {
  const y = fStopToY(fStop, y0, y1);
  const fillH = Math.max(0.02, y1 - y);
  const { begin, dragging } = useYDrag((worldY) => {
    onChange(yToFStop(worldY, y0, y1));
  });
  const { controls } = useThree();
  const [hovered, setHovered] = useState(false);
  const down = useRef({ x: 0, y: 0 });

  const cycle = () => onChange(nextFStop(fStop));

  return (
    <group position={position} rotation={[0, -0.35, 0]}>
      {/* Base pedestal collar */}
      <mesh position={[0, 0.06, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.16, 0.21, 0.1, 24]} />
        <meshStandardMaterial color="#241513" metalness={0.78} roughness={0.28} />
      </mesh>

      {/* Brushed dark-bronze guide column */}
      <mesh position={[0, (y0 + y1) / 2 - 0.18, 0]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.024, 0.024, y1 - y0 + 0.56, 16]} />
        <meshStandardMaterial color="#3a2420" metalness={0.82} roughness={0.26} />
      </mesh>

      {/* Luminous active light-transmission bar (wider aperture at bottom = taller glow) */}
      <mesh position={[0, y + fillH / 2, 0.014]} raycast={skipRaycast}>
        <cylinderGeometry args={[0.013, 0.013, fillH, 12]} />
        <meshStandardMaterial color="#e0324c" emissive="#c41e3a" emissiveIntensity={0.95} toneMapped={false} />
      </mesh>

      {/* Graduated f-stop tick marks */}
      {F_STOPS.map((stop) => {
        const ty = fStopToY(stop, y0, y1);
        return (
          <group key={stop} position={[0, ty, 0]}>
            <mesh position={[-0.08, 0, 0]} raycast={skipRaycast}>
              <boxGeometry args={[0.09, 0.008, 0.012]} />
              <meshStandardMaterial color="#a87c68" metalness={0.7} roughness={0.3} />
            </mesh>
            <Text
              position={[-0.16, 0, 0]}
              fontSize={0.056}
              color="#bfa08e"
              anchorX="right"
              anchorY="middle"
              raycast={skipRaycast}
            >
              {`f/${stop}`}
            </Text>
          </group>
        );
      })}

      <Text
        position={[0, y1 + 0.19, 0]}
        fontSize={0.066}
        color="#d8bfb0"
        anchorX="center"
        anchorY="middle"
        letterSpacing={0.1}
        raycast={skipRaycast}
      >
        APERTURE
      </Text>

      {/* Anodized crimson & brass aperture ring puck */}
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
            down.current = { x: event.clientX, y: event.clientY };
            begin(y);
          }}
          onClick={(event) => {
            event.stopPropagation();
            const dx = event.clientX - down.current.x;
            const dy = event.clientY - down.current.y;
            if (dx * dx + dy * dy > 36) return;
            cycle();
          }}
        >
          <cylinderGeometry args={[hovered ? 0.16 : 0.145, hovered ? 0.16 : 0.145, 0.08, 28]} />
          <meshStandardMaterial
            color="#2a1216"
            emissive="#c41e3a"
            emissiveIntensity={hovered ? 0.55 : 0.24}
            metalness={0.82}
            roughness={0.22}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.04]} raycast={skipRaycast}>
          <torusGeometry args={[0.105, 0.014, 10, 28]} />
          <meshStandardMaterial
            color="#ff4864"
            emissive="#c41e3a"
            emissiveIntensity={hovered ? 1.35 : 0.9}
            toneMapped={false}
          />
        </mesh>
        <Html position={[0.38, 0, 0]} center style={{ pointerEvents: "auto" }} zIndexRange={[30, 10]}>
          <button type="button" className="iris-chip" onClick={cycle}>
            {`f/${formatFStop(fStop)}`}
          </button>
        </Html>
      </group>
    </group>
  );
}

type PrintSpec = {
  id: "harbor" | "room" | "figure" | "street";
  title: string;
  meta: string;
  rest: [number, number, number];
  rotation: [number, number, number];
  palette: [string, string, string];
};

export const PRINTS: PrintSpec[] = [
  {
    id: "harbor",
    title: "Harbor grain",
    meta: "35MM · TRI-X 400",
    rest: [-3.2, 1.7, -1.4],
    rotation: [0, 0.55, 0],
    palette: ["#15202c", "#d2ad76", "#efe5d6"],
  },
  {
    id: "room",
    title: "Room light",
    meta: "50MM · PORTRA 160",
    rest: [3.4, 1.85, -1.1],
    rotation: [0, -0.6, 0],
    palette: ["#221510", "#dc7240", "#f4dec0"],
  },
  {
    id: "figure",
    title: "Figure",
    meta: "35MM · HP5 PLUS",
    rest: [-2.6, 2.15, 1.8],
    rotation: [0, 0.9, 0],
    palette: ["#121418", "#8e949e", "#efeae0"],
  },
  {
    id: "street",
    title: "Street wet",
    meta: "28MM · CINESTILL 800T",
    rest: [2.8, 2.05, 2.0],
    rotation: [0, -0.95, 0],
    palette: ["#0d1b24", "#46b4c6", "#e0eef2"],
  },
];

const printTextureCache: Partial<Record<PrintSpec["id"], CanvasTexture>> = {};

/** Procedural archival mat + atmospheric silver-gelatin / darkroom print artwork. */
function getPrintTexture(spec: PrintSpec): CanvasTexture {
  const cached = printTextureCache[spec.id];
  if (cached) return cached;

  const w = 512;
  const h = 400;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Warm museum rag mat board
  ctx.fillStyle = "#efe8dc";
  ctx.fillRect(0, 0, w, h);

  // Beveled mat window cutout shadow
  const mx = 46;
  const my = 38;
  const mw = w - mx * 2;
  const mh = h - my * 2 - 14;
  ctx.strokeStyle = "#c8bead";
  ctx.lineWidth = 3;
  ctx.strokeRect(mx - 2, my - 2, mw + 4, mh + 4);

  ctx.save();
  ctx.beginPath();
  ctx.rect(mx, my, mw, mh);
  ctx.clip();

  const [dark, mid, light] = spec.palette;
  const sky = ctx.createLinearGradient(mx, my, mx, my + mh);
  sky.addColorStop(0, dark);
  sky.addColorStop(0.62, mid);
  sky.addColorStop(1, dark);
  ctx.fillStyle = sky;
  ctx.fillRect(mx, my, mw, mh);

  if (spec.id === "harbor") {
    // Distant mountain ridge + harbor horizon + shimmering ferry reflection column
    const sun = ctx.createRadialGradient(mx + mw * 0.66, my + mh * 0.36, 4, mx + mw * 0.66, my + mh * 0.36, 120);
    sun.addColorStop(0, light);
    sun.addColorStop(0.45, "rgba(210, 173, 118, 0.38)");
    sun.addColorStop(1, "rgba(21, 32, 44, 0)");
    ctx.fillStyle = sun;
    ctx.fillRect(mx, my, mw, mh);

    ctx.fillStyle = "#0e1620";
    ctx.beginPath();
    ctx.moveTo(mx, my + mh * 0.54);
    ctx.lineTo(mx + mw * 0.24, my + mh * 0.42);
    ctx.lineTo(mx + mw * 0.48, my + mh * 0.49);
    ctx.lineTo(mx + mw * 0.78, my + mh * 0.39);
    ctx.lineTo(mx + mw, my + mh * 0.48);
    ctx.lineTo(mx + mw, my + mh * 0.56);
    ctx.closePath();
    ctx.fill();

    // Water shimmer bars
    for (let i = 0; i < 24; i += 1) {
      const ry = my + mh * 0.58 + i * 5.2;
      const spread = 18 + i * 2.4;
      ctx.fillStyle = i % 2 === 0 ? light : mid;
      ctx.globalAlpha = 0.58 - i * 0.018;
      ctx.fillRect(mx + mw * 0.66 - spread * 0.5, ry, spread, 2.2);
    }
    ctx.globalAlpha = 1;
  } else if (spec.id === "room") {
    // Diagonal warm window shaft across dark interior wall & table
    ctx.fillStyle = "#160d0a";
    ctx.fillRect(mx, my, mw, mh);
    const beam = ctx.createLinearGradient(mx + 40, my, mx + mw * 0.85, my + mh);
    beam.addColorStop(0, light);
    beam.addColorStop(0.55, mid);
    beam.addColorStop(1, "rgba(34, 21, 16, 0.05)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(mx + 65, my);
    ctx.lineTo(mx + 190, my);
    ctx.lineTo(mx + mw - 30, my + mh);
    ctx.lineTo(mx + 140, my + mh);
    ctx.closePath();
    ctx.fill();

    // Window mullion shadow bars
    ctx.strokeStyle = "rgba(22, 13, 10, 0.72)";
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(mx + 128, my);
    ctx.lineTo(mx + 255, my + mh);
    ctx.moveTo(mx + 60, my + mh * 0.46);
    ctx.lineTo(mx + mw - 40, my + mh * 0.54);
    ctx.stroke();
  } else if (spec.id === "figure") {
    // High-key misty silver-gelatin gradient + solitary silhouette & long shadow
    const fog = ctx.createRadialGradient(mx + mw * 0.5, my + mh * 0.42, 16, mx + mw * 0.5, my + mh * 0.48, 220);
    fog.addColorStop(0, light);
    fog.addColorStop(0.6, mid);
    fog.addColorStop(1, dark);
    ctx.fillStyle = fog;
    ctx.fillRect(mx, my, mw, mh);

    ctx.fillStyle = "#0b0d10";
    ctx.fillRect(mx, my + mh * 0.72, mw, mh * 0.28);
    // Solitary figure
    const fx = mx + mw * 0.46;
    const fy = my + mh * 0.72;
    ctx.beginPath();
    ctx.arc(fx, fy - 76, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(fx - 16, fy - 62);
    ctx.lineTo(fx + 16, fy - 62);
    ctx.lineTo(fx + 11, fy);
    ctx.lineTo(fx - 11, fy);
    ctx.closePath();
    ctx.fill();
  } else {
    // Rain-slicked night street with bokeh halation orbs & wet asphalt reflections
    ctx.fillStyle = "#081219";
    ctx.fillRect(mx, my, mw, mh);
    const orbs: [number, number, number, string][] = [
      [0.28, 0.36, 36, mid],
      [0.44, 0.42, 24, light],
      [0.68, 0.34, 44, "#e85d4a"],
      [0.78, 0.44, 22, light],
    ];
    for (const [ox, oy, rad, col] of orbs) {
      const cx = mx + mw * ox;
      const cy = my + mh * oy;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      g.addColorStop(0, light);
      g.addColorStop(0.4, col);
      g.addColorStop(1, "rgba(8, 18, 25, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);

      // Vertical wet pavement reflection streak
      const streak = ctx.createLinearGradient(cx, my + mh * 0.56, cx, my + mh);
      streak.addColorStop(0, col);
      streak.addColorStop(1, "rgba(8, 18, 25, 0)");
      ctx.fillStyle = streak;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(cx - rad * 0.28, my + mh * 0.56, rad * 0.56, mh * 0.44);
      ctx.globalAlpha = 1;
    }
  }

  // Subtle silver-halide film grain pass
  for (let i = 0; i < 1600; i += 1) {
    const gx = mx + ((i * 73) % mw);
    const gy = my + ((i * 137) % mh);
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,255,255,0.055)" : "rgba(0,0,0,0.06)";
    ctx.fillRect(gx, gy, 2, 2);
  }
  ctx.restore();

  // Pencil plate caption along bottom mat margin
  ctx.fillStyle = "#6e6458";
  ctx.font = '600 13px "Helvetica Neue", Arial, sans-serif';
  ctx.textAlign = "left";
  ctx.fillText(spec.meta, mx, h - 18);
  ctx.textAlign = "right";
  ctx.fillText("1 / 5", w - mx, h - 18);

  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  printTextureCache[spec.id] = tex;
  return tex;
}

type PrintProps = {
  spec: PrintSpec;
  selected: boolean;
  exposure: number;
  onSelect: (id: string) => void;
};

export function HangingPrint({ spec, selected, exposure, onSelect }: PrintProps) {
  const root = useRef<Group>(null);
  const { controls } = useThree();
  const [hovered, setHovered] = useState(false);
  const inspect: [number, number, number] = [0, 1.55, 2.15];
  const printTex = useMemo(() => getPrintTexture(spec), [spec]);

  useFrame((_, delta) => {
    const group = root.current;
    if (!group) return;
    const goal = selected ? inspect : spec.rest;
    group.position.x += (goal[0] - group.position.x) * Math.min(1, delta * 4.2);
    group.position.y += (goal[1] - group.position.y) * Math.min(1, delta * 4.2);
    group.position.z += (goal[2] - group.position.z) * Math.min(1, delta * 4.2);
    const rotY = selected ? 0 : spec.rotation[1];
    group.rotation.y += (rotY - group.rotation.y) * Math.min(1, delta * 4.2);
  });

  const emit = Math.min(0.85, 0.06 + exposure * 0.34);

  return (
    <group ref={root} position={spec.rest} rotation={spec.rotation}>
      {/* Twin darkroom suspension wires + stainless clips */}
      {([-0.52, 0.52] as const).map((cx) => (
        <group key={cx} position={[cx, 0, 0]}>
          <mesh position={[0, 1.45, 0]} raycast={skipRaycast}>
            <cylinderGeometry args={[0.005, 0.005, 1.75, 6]} />
            <meshStandardMaterial color="#5c463c" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.61, 0.01]} raycast={skipRaycast}>
            <boxGeometry args={[0.048, 0.075, 0.045]} />
            <meshStandardMaterial color="#b8bec6" metalness={0.88} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Walnut / ebony gallery frame */}
      <mesh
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
        onClick={(event) => {
          event.stopPropagation();
          onSelect(spec.id);
        }}
      >
        <boxGeometry args={[1.54, 1.22, 0.068]} />
        <meshStandardMaterial
          color={hovered || selected ? "#3d2a20" : "#221610"}
          roughness={0.52}
          metalness={0.22}
        />
      </mesh>

      {/* Thin brushed-brass inner liner */}
      <mesh position={[0, 0, 0.035]} raycast={skipRaycast}>
        <boxGeometry args={[1.43, 1.11, 0.006]} />
        <meshStandardMaterial color="#9c7a44" metalness={0.78} roughness={0.26} />
      </mesh>

      {/* Archival matted silver-gelatin print face */}
      <mesh position={[0, 0, 0.04]} raycast={skipRaycast}>
        <planeGeometry args={[1.38, 1.06]} />
        <meshStandardMaterial
          map={printTex}
          emissive={spec.palette[1]}
          emissiveMap={printTex}
          emissiveIntensity={emit}
          roughness={0.36}
          metalness={0.08}
        />
      </mesh>

      <Text
        position={[0, -0.71, 0.04]}
        fontSize={0.074}
        color={selected || hovered ? "#f5e6d6" : "#d4beaa"}
        anchorX="center"
        letterSpacing={0.06}
        outlineWidth={0.004}
        outlineColor="#12080a"
        raycast={skipRaycast}
      >
        {spec.title.toUpperCase()}
      </Text>
    </group>
  );
}
