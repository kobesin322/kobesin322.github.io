import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  CatmullRomCurve3,
  InstancedMesh,
  Object3D,
  TubeGeometry,
  Vector3,
  type Group,
} from "three";
import { skipRaycast } from "../lib/skipRaycast";
import { getBeveledPrismGeometry } from "../scene/TradingCraft";

type Candle = {
  x: number;
  z: number;
  rotY: number;
  close: number;
  bodyCenterY: number;
  bodyH: number;
  wickCenterY: number;
  wickH: number;
  volH: number;
  w: number;
  gain: boolean;
};

const dummy = new Object3D();

/** Curved amphitheater of realistic OHLC candlesticks with wicks, volume bars, and EMA curve. */
function makeCandles(): Candle[] {
  const out: Candle[] = [];
  const count = 24;
  let price = 1.05;

  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const angle = Math.PI * 1.05 + t * Math.PI * 0.9;
    const radius = 5.45;
    const delta = Math.sin(i * 1.15) * 0.32 + Math.cos(i * 0.45) * 0.14;
    const open = price;
    const close = Math.max(0.52, Math.min(2.68, open + delta));
    price = close;

    const gain = close >= open;
    const loBody = Math.min(open, close);
    const hiBody = Math.max(open, close);
    const bodyH = Math.max(0.14, hiBody - loBody);
    const upperWick = 0.14 + ((i * 7) % 5) * 0.08;
    const lowerWick = 0.12 + ((i * 11) % 4) * 0.07;
    const low = Math.max(0.22, loBody - lowerWick);
    const high = hiBody + upperWick;
    const volH = 0.08 + Math.min(0.34, Math.abs(delta) * 0.65 + ((i * 5) % 4) * 0.04);

    out.push({
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius - 0.35,
      rotY: -angle + Math.PI / 2,
      close,
      bodyCenterY: loBody + bodyH / 2,
      bodyH,
      wickCenterY: (low + high) / 2,
      wickH: high - low,
      volH,
      w: 0.195,
      gain,
    });
  }
  return out;
}

function CandleBatch({
  items,
  color,
  wickColor,
}: {
  items: Candle[];
  color: string;
  wickColor: string;
}) {
  const bodyRef = useRef<InstancedMesh>(null);
  const wickRef = useRef<InstancedMesh>(null);
  const volRef = useRef<InstancedMesh>(null);
  const bevelPrism = useMemo(() => getBeveledPrismGeometry(), []);

  useLayoutEffect(() => {
    const bodies = bodyRef.current;
    const wicks = wickRef.current;
    const vols = volRef.current;
    if (!bodies || !wicks || !vols || items.length === 0) return;

    items.forEach((c, i) => {
      dummy.position.set(c.x, c.bodyCenterY, c.z);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.set(c.w, c.bodyH, c.w * 0.76);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);

      dummy.position.set(c.x, c.wickCenterY, c.z);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.set(0.022, c.wickH, 0.022);
      dummy.updateMatrix();
      wicks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(c.x, c.volH / 2 + 0.01, c.z);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.set(c.w * 0.8, c.volH, c.w * 0.44);
      dummy.updateMatrix();
      vols.setMatrixAt(i, dummy.matrix);
    });

    bodies.instanceMatrix.needsUpdate = true;
    wicks.instanceMatrix.needsUpdate = true;
    vols.instanceMatrix.needsUpdate = true;
  }, [items]);

  if (items.length === 0) return null;

  return (
    <>
      <instancedMesh
        ref={bodyRef}
        args={[bevelPrism, undefined, items.length]}
        raycast={skipRaycast}
        frustumCulled
      >
        <meshPhysicalMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.32}
          roughness={0.14}
          metalness={0.3}
          clearcoat={0.75}
          clearcoatRoughness={0.1}
          transparent
          opacity={0.88}
        />
      </instancedMesh>
      <instancedMesh
        ref={wickRef}
        args={[undefined, undefined, items.length]}
        raycast={skipRaycast}
        frustumCulled
      >
        <cylinderGeometry args={[1, 1, 1, 8]} />
        <meshStandardMaterial
          color={wickColor}
          emissive={color}
          emissiveIntensity={0.28}
          roughness={0.22}
          metalness={0.72}
        />
      </instancedMesh>
      <instancedMesh
        ref={volRef}
        args={[bevelPrism, undefined, items.length]}
        raycast={skipRaycast}
        frustumCulled
      >
        <meshPhysicalMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.18}
          roughness={0.28}
          metalness={0.28}
          clearcoat={0.45}
          transparent
          opacity={0.36}
        />
      </instancedMesh>
    </>
  );
}

type Props = {
  reduceMotion?: boolean;
};

export function CandleField({ reduceMotion = false }: Props) {
  const group = useRef<Group>(null);
  const candles = useMemo(() => makeCandles(), []);
  const gain = useMemo(() => candles.filter((c) => c.gain), [candles]);
  const loss = useMemo(() => candles.filter((c) => !c.gain), [candles]);

  const emaTube = useMemo(() => {
    let ema = candles[0].close;
    const alpha = 0.36;
    const pts = candles.map((c) => {
      ema = ema + alpha * (c.close - ema);
      return new Vector3(c.x * 0.985, ema, c.z * 0.985);
    });
    const curve = new CatmullRomCurve3(pts);
    return new TubeGeometry(curve, 64, 0.016, 8, false);
  }, [candles]);

  useEffect(() => () => emaTube.dispose(), [emaTube]);

  useFrame(({ clock }) => {
    if (!group.current || reduceMotion) return;
    group.current.position.y = Math.sin(clock.elapsedTime * 0.25) * 0.05;
  });

  return (
    <group ref={group}>
      <CandleBatch items={gain} color="#2ad894" wickColor="#9ff4d2" />
      <CandleBatch items={loss} color="#f25568" wickColor="#ffb2bc" />
      {/* Smooth luminous EMA ribbon threading the amphitheater */}
      <mesh geometry={emaTube} raycast={skipRaycast}>
        <meshBasicMaterial
          color="#6bb2ff"
          transparent
          opacity={0.76}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
