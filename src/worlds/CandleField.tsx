import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { InstancedMesh, Object3D, type Group } from "three";
import { skipRaycast } from "../lib/skipRaycast";

type Candle = {
  x: number;
  z: number;
  rotY: number;
  bodyCenterY: number;
  bodyH: number;
  wickCenterY: number;
  wickH: number;
  w: number;
  gain: boolean;
};

const dummy = new Object3D();

/** Curved amphitheater of realistic OHLC candlesticks with upper & lower wicks. */
function makeCandles(): Candle[] {
  const out: Candle[] = [];
  const count = 22;
  let price = 1.05;

  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1);
    const angle = Math.PI * 1.06 + t * Math.PI * 0.88;
    const radius = 5.45;
    const delta = Math.sin(i * 1.15) * 0.32 + Math.cos(i * 0.45) * 0.14;
    const open = price;
    const close = Math.max(0.45, Math.min(2.65, open + delta));
    price = close;

    const gain = close >= open;
    const loBody = Math.min(open, close);
    const hiBody = Math.max(open, close);
    const bodyH = Math.max(0.14, hiBody - loBody);
    const upperWick = 0.14 + ((i * 7) % 5) * 0.08;
    const lowerWick = 0.12 + ((i * 11) % 4) * 0.07;
    const low = Math.max(0.12, loBody - lowerWick);
    const high = hiBody + upperWick;

    out.push({
      x: Math.cos(angle) * radius,
      z: Math.sin(angle) * radius - 0.35,
      rotY: -angle + Math.PI / 2,
      bodyCenterY: loBody + bodyH / 2,
      bodyH,
      wickCenterY: (low + high) / 2,
      wickH: high - low,
      w: 0.19,
      gain,
    });
  }
  return out;
}

function CandleBatch({ items, color, wickColor }: { items: Candle[]; color: string; wickColor: string }) {
  const bodyRef = useRef<InstancedMesh>(null);
  const wickRef = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const bodies = bodyRef.current;
    const wicks = wickRef.current;
    if (!bodies || !wicks || items.length === 0) return;

    items.forEach((c, i) => {
      dummy.position.set(c.x, c.bodyCenterY, c.z);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.set(c.w, c.bodyH, c.w * 0.72);
      dummy.updateMatrix();
      bodies.setMatrixAt(i, dummy.matrix);

      dummy.position.set(c.x, c.wickCenterY, c.z);
      dummy.rotation.set(0, c.rotY, 0);
      dummy.scale.set(0.022, c.wickH, 0.022);
      dummy.updateMatrix();
      wicks.setMatrixAt(i, dummy.matrix);
    });

    bodies.instanceMatrix.needsUpdate = true;
    wicks.instanceMatrix.needsUpdate = true;
  }, [items]);

  if (items.length === 0) return null;

  return (
    <>
      <instancedMesh
        ref={bodyRef}
        args={[undefined, undefined, items.length]}
        raycast={skipRaycast}
        frustumCulled
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={0.28}
          roughness={0.22}
          metalness={0.35}
          transparent
          opacity={0.82}
        />
      </instancedMesh>
      <instancedMesh
        ref={wickRef}
        args={[undefined, undefined, items.length]}
        raycast={skipRaycast}
        frustumCulled
      >
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshStandardMaterial
          color={wickColor}
          emissive={color}
          emissiveIntensity={0.25}
          roughness={0.28}
          metalness={0.65}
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

  useFrame(({ clock }) => {
    if (!group.current || reduceMotion) return;
    group.current.position.y = Math.sin(clock.elapsedTime * 0.25) * 0.05;
  });

  return (
    <group ref={group}>
      <CandleBatch items={gain} color="#2ad894" wickColor="#9ff4d2" />
      <CandleBatch items={loss} color="#f25568" wickColor="#ffb2bc" />
    </group>
  );
}
