import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Billboard, Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import type { Selection, StarNode } from "../types";
import { CameraCraft } from "./CameraCraft";
import { HubCore } from "./HubCore";
import { PokerCraft } from "./PokerCraft";
import { SatelliteCraft } from "./SatelliteCraft";
import { TradingCraft } from "./TradingCraft";

type Props = {
  star: StarNode;
  selection: Selection;
  onSelect: (selection: Selection) => void;
};

function isFocused(starId: string, selection: Selection): boolean {
  return (
    (selection.kind === "star" || selection.kind === "world") && selection.id === starId
  );
}

const CAMERA_REST_Y = -0.55;
const POKER_REST_Y = -0.5;
const TRADING_REST_Y = -0.48;

export function Star({ star, selection, onSelect }: Props) {
  const craft = useRef<Group>(null);
  const root = useRef<Group>(null);
  const scale = useRef(1);
  const [hovered, setHovered] = useState(false);
  const isHub = star.id === "hub";
  const isCamera = star.world === "photography";
  const isPoker = star.world === "poker";
  const isTrading = star.world === "trading";
  const posed = isCamera || isPoker || isTrading;

  // Outward radial three-quarter yaw for upright concept sculptures
  const conceptRestY = useMemo(
    () => Math.atan2(star.position[0], star.position[2]) + 0.22,
    [star.position],
  );
  const restY = isPoker
    ? POKER_REST_Y
    : isTrading
      ? TRADING_REST_Y
      : isCamera
        ? CAMERA_REST_Y
        : conceptRestY;

  const entering = selection.kind === "world" && selection.id === star.id;
  const focused = isFocused(star.id, selection);
  const active = focused || hovered;
  const showLabel = !entering && !focused && (isHub || hovered);
  const idleSpin = !isHub && !entering && !focused && selection.kind === "none";
  const down = useRef({ x: 0, y: 0 });
  const hitRadius = isHub ? 0.72 : posed ? 0.92 : 0.62;
  const labelY = isHub ? 1.08 : posed ? 0.92 : 0.68;

  useLayoutEffect(() => {
    if (isHub || !craft.current) return;
    craft.current.rotation.set(0, restY, 0);
  }, [isHub, restY]);

  useFrame((state, delta) => {
    if (craft.current && !isHub) {
      if (idleSpin) {
        if (posed) {
          craft.current.rotation.y = restY + Math.sin(state.clock.elapsedTime * 0.35) * 0.32;
        } else {
          craft.current.rotation.y += delta * 0.22;
        }
      } else {
        // Shortest-arc lerp back to three-quarter hero yaw when focused
        let diff = ((restY - craft.current.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        craft.current.rotation.y += diff * Math.min(1, delta * 3.4);
      }
    }
    if (root.current) {
      const goal = entering ? 7.5 : 1;
      if (Math.abs(goal - scale.current) < 0.001) {
        if (scale.current !== goal) {
          scale.current = goal;
          root.current.scale.setScalar(goal);
        }
        return;
      }
      scale.current += (goal - scale.current) * Math.min(1, delta * 2.4);
      root.current.scale.setScalar(scale.current);
    }
  });

  const lit = !entering && (active || selection.kind === "none");

  return (
    <group ref={root} position={star.position}>
      {isHub ? (
        <HubCore
          color={star.color}
          luminosity={star.luminosity}
          active={active}
          emitLight={selection.kind === "none" || active}
        />
      ) : (
        <group ref={craft} scale={posed ? 1.35 : 1.22}>
          {isCamera ? (
            <CameraCraft
              color={star.color}
              luminosity={star.luminosity}
              active={active}
              lit={lit}
            />
          ) : isPoker ? (
            <PokerCraft
              color={star.color}
              luminosity={star.luminosity}
              active={active}
              lit={lit}
            />
          ) : isTrading ? (
            <TradingCraft
              color={star.color}
              luminosity={star.luminosity}
              active={active}
              lit={lit}
            />
          ) : (
            <SatelliteCraft
              starId={star.id}
              color={star.color}
              luminosity={star.luminosity}
              active={active}
            />
          )}
        </group>
      )}
      <mesh
        onPointerOver={(event) => {
          event.stopPropagation();
          setHovered(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHovered(false);
          document.body.style.cursor = "auto";
        }}
        onPointerDown={(event) => {
          down.current = { x: event.clientX, y: event.clientY };
        }}
        onClick={(event) => {
          event.stopPropagation();
          const dx = event.clientX - down.current.x;
          const dy = event.clientY - down.current.y;
          if (dx * dx + dy * dy > 25) return;
          if (selection.kind === "star" && selection.id === star.id && star.world) {
            onSelect({ kind: "world", id: star.id });
            return;
          }
          onSelect({ kind: "star", id: star.id });
        }}
      >
        <sphereGeometry args={[hitRadius, 12, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {showLabel && (
        <Billboard follow position={[0, labelY, 0]}>
          <Html
            center
            distanceFactor={9}
            style={{ pointerEvents: "none" }}
            zIndexRange={[20, 0]}
          >
            <div
              className={`star-tag${active ? " is-on" : ""}`}
              style={{ borderColor: star.color, color: active ? star.color : undefined }}
            >
              {star.title}
              {star.world ? (
                <span style={{ color: star.color }}>world</span>
              ) : (
                star.status === "concept" && <span style={{ color: star.color }}>concept</span>
              )}
            </div>
          </Html>
        </Billboard>
      )}
    </group>
  );
}
