/**
 * The canonical accessible DOM mirror — ALWAYS mounted alongside the visual
 * canvas. This is the structural fix for the "opaque canvas" a11y gap: every
 * draggable scene {@link Entity} becomes a focusable `<button>` and every
 * {@link SnapTarget} becomes an addressable region with text occupancy state.
 *
 * Interaction model:
 *  - Pointer users drive the Pixi canvas (B4); this overlay mirrors the result.
 *  - Keyboard / switch / SR users drive THIS overlay directly: Tab to an entity,
 *    Enter/Space to pick it up, an Arrow key to choose the nearest accepting snap
 *    in that direction, Enter/Space again to drop. The drop calls
 *    {@link DomBackendProps.onMoveToSnap} — the hook owns snap acceptance
 *    (capacity / `accepts`); this component never re-implements it.
 *
 * Non-negotiable: state is never color-only. Each node carries a text label, a
 * shape/icon glyph, and a text occupancy string ("empty" / "filled"), plus a
 * visually-hidden `aria-live="polite"` region announces the latest placement.
 *
 * Positioning: entities are absolutely positioned at `entity.pos` (the scene-space
 * CENTER), offset by half the shape extents so the node's box is centered on the
 * point. Every node is at least 44×44px (touch target floor), so the hit box may
 * exceed the visual shape — intentional for accessibility.
 */

import { useEffect, useRef, useState } from "react";
import type { DomBackendProps } from "./backend";
import type { Entity, SnapTarget } from "../scene";

const MIN_HIT = 56; // px — minimum touch target for small hands

/** Half-extent of an entity's shape in each axis (for centering its box). */
function halfExtent(e: Entity): { hw: number; hh: number } {
  if (e.shape.type === "circle") return { hw: e.shape.r, hh: e.shape.r };
  return { hw: e.shape.w / 2, hh: e.shape.h / 2 };
}

/** A stable glyph per entity kind so state is conveyed by shape/icon, not color. */
function kindGlyph(kind: Entity["kind"]): string {
  switch (kind) {
    case "counter":
      return "●";
    case "unit":
      return "▪";
    case "rod":
      return "▮";
    case "marker":
      return "▲";
    case "weight":
      return "◆";
    case "key":
      return "◯";
    case "slot":
      return "▢";
    default: {
      const _exhaustive: never = kind;
      return _exhaustive;
    }
  }
}

export type Dir = "up" | "down" | "left" | "right";

export const ARROW_DIR: Record<string, Dir | undefined> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

/**
 * Nearest snap (by Euclidean distance) lying in the given direction from the
 * entity, restricted to snaps that accept the entity's kind and have room. The
 * direction test uses the dominant axis displacement so ArrowRight requires the
 * snap to be predominantly to the right. Returns the snap id or null.
 */
export function nearestSnapInDirection(entity: Entity, snaps: SnapTarget[], dir: Dir): string | null {
  let best: { id: string; d: number } | null = null;
  for (const snap of snaps) {
    if (!snap.accepts.includes(entity.kind)) continue;
    if (snap.occupants.length >= snap.capacity && !snap.occupants.includes(entity.id)) continue;
    const dx = snap.pos.x - entity.pos.x;
    const dy = snap.pos.y - entity.pos.y;
    const inDir =
      (dir === "right" && dx > 0 && Math.abs(dx) >= Math.abs(dy)) ||
      (dir === "left" && dx < 0 && Math.abs(dx) >= Math.abs(dy)) ||
      (dir === "down" && dy > 0 && Math.abs(dy) >= Math.abs(dx)) ||
      (dir === "up" && dy < 0 && Math.abs(dy) >= Math.abs(dx));
    if (!inDir) continue;
    const d = Math.hypot(dx, dy);
    if (best === null || d < best.d || (d === best.d && snap.id < best.id)) {
      best = { id: snap.id, d };
    }
  }
  return best?.id ?? null;
}

export default function DomBackend({
  scene,
  onEntityPointer,
  onMoveToSnap,
  liveMessage,
}: DomBackendProps) {
  // Pick-up state for the keyboard drag: which entity is "in hand", and the snap
  // currently targeted by the latest Arrow key. Local to the overlay.
  const [heldId, setHeldId] = useState<string | null>(null);
  const [targetSnap, setTargetSnap] = useState<string | null>(null);
  // Derived announcement when no explicit liveMessage is provided.
  const [autoMessage, setAutoMessage] = useState<string>("");
  const heldRef = useRef<string | null>(null);
  heldRef.current = heldId;

  // If the held entity vanished from the scene (e.g. group-of-ten collapse),
  // clear the pick-up so we never address a dead id.
  useEffect(() => {
    if (heldId !== null && !scene.entities.has(heldId)) {
      setHeldId(null);
      setTargetSnap(null);
    }
  }, [heldId, scene]);

  const draggables = [...scene.entities.values()]
    .filter((e) => e.draggable)
    .sort((a, b) => a.tabIndexOrder - b.tabIndexOrder);

  function announce(msg: string) {
    setAutoMessage(msg);
  }

  function handleKeyDown(entity: Entity, ev: React.KeyboardEvent) {
    const dir = ARROW_DIR[ev.key];
    if (dir !== undefined) {
      ev.preventDefault();
      if (heldRef.current !== entity.id) return; // only steer while held
      const sid = nearestSnapInDirection(entity, scene.snaps, dir);
      if (sid !== null) {
        setTargetSnap(sid);
        const snap = scene.snaps.find((s) => s.id === sid);
        announce(`${entity.a11yLabel} aimed at ${snap?.a11yLabel ?? sid}`);
      }
      return;
    }
    if (ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (heldRef.current !== entity.id) {
        // pick up
        setHeldId(entity.id);
        setTargetSnap(null);
        announce(`${entity.a11yLabel} picked up`);
      } else {
        // drop into the targeted snap (if any)
        if (targetSnap !== null) {
          onMoveToSnap(entity.id, targetSnap);
          const snap = scene.snaps.find((s) => s.id === targetSnap);
          announce(`${entity.a11yLabel} placed in ${snap?.a11yLabel ?? targetSnap}`);
        }
        setHeldId(null);
        setTargetSnap(null);
      }
    }
  }

  const message = liveMessage ?? autoMessage;

  return (
    // biome-ignore lint/a11y/useSemanticElements: the mirror is an absolutely positioned overlay on the board, not a form group; <fieldset> would change its layout and semantics.
    <div
      data-testid="dom-mirror"
      role="group"
      aria-label="Interactive math objects"
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {/* Snap regions — addressable, with text occupancy (never color-only). */}
      {scene.snaps.map((snap) => {
        const occupied = snap.occupants.length > 0;
        const state = occupied
          ? `filled, ${snap.occupants.length} of ${snap.capacity}`
          : "empty";
        return (
          // biome-ignore lint/a11y/useSemanticElements: a snap region is an absolutely positioned, pointer-transparent area over the board, not a form group.
          <div
            key={snap.id}
            data-testid={`snap-${snap.id}`}
            data-snap-id={snap.id}
            role="group"
            aria-label={`${snap.a11yLabel}: ${state}`}
            style={{
              position: "absolute",
              left: snap.pos.x - Math.max(snap.radius, MIN_HIT / 2),
              top: snap.pos.y - Math.max(snap.radius, MIN_HIT / 2),
              minWidth: MIN_HIT,
              minHeight: MIN_HIT,
              pointerEvents: "none",
            }}
          >
            <span className="sr-only">
              {snap.a11yLabel}: {state}
            </span>
          </div>
        );
      })}

      {/* Entity nodes — focusable buttons, label + glyph + occupancy text. */}
      {draggables.map((entity) => {
        const { hw, hh } = halfExtent(entity);
        const boxW = Math.max(hw * 2, MIN_HIT);
        const boxH = Math.max(hh * 2, MIN_HIT);
        const held = heldId === entity.id;
        const occText = entity.occupies !== null ? "placed" : "free";
        return (
          <button
            key={entity.id}
            type="button"
            data-testid="entity-node"
            data-entity-id={entity.id}
            aria-label={entity.a11yLabel}
            aria-pressed={held}
            onKeyDown={(ev) => handleKeyDown(entity, ev)}
            onPointerDown={(ev) => onEntityPointer?.(entity.id, ev)}
            style={{
              position: "absolute",
              left: entity.pos.x - boxW / 2,
              top: entity.pos.y - boxH / 2,
              minWidth: MIN_HIT,
              minHeight: MIN_HIT,
              width: boxW,
              height: boxH,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
              border: held ? "3px solid var(--color-retry, #E69F00)" : "2px solid var(--color-ink, #1f2937)",
              borderRadius: entity.shape.type === "circle" ? "50%" : 8,
              background: "var(--color-bg, #ffffff)",
              color: "var(--color-ink, #1f2937)",
              cursor: "pointer",
              pointerEvents: "auto",
            }}
          >
            <span aria-hidden="true">{kindGlyph(entity.kind)}</span>
            <span className="sr-only">
              {entity.a11yLabel}, {occText}
              {held ? ", held" : ""}
            </span>
          </button>
        );
      })}

      {/* Visually-hidden polite announcer for the latest placement. */}
      <div aria-live="polite" aria-atomic="true" className="sr-only" data-testid="dom-mirror-live">
        {message}
      </div>
    </div>
  );
}
