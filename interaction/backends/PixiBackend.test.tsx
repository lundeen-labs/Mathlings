import { describe, it, expect, vi } from "vitest";

// Mock @pixi/react so the render-smoke runs in happy-dom (no WebGL/GPU). The
// existing manipulatives never render the real Pixi path in tests either — they
// exercise the DOM mirror; here we stub the Pixi primitives to plain hosts so we
// can assert PixiBackend mounts (and is aria-hidden) without a GPU context.
vi.mock("@pixi/react", () => {
  const React = require("react");
  return {
    extend: () => {},
    useTick: () => {},
    Application: ({ children }: { children?: React.ReactNode }) =>
      React.createElement("div", { "data-testid": "pixi-application" }, children),
  };
});

import { render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import PixiBackend, { toPointerSample, type FederatedLike } from "./PixiBackend";
import { createScene, type Entity, type Scene, type SnapTarget } from "../scene";
import type { Answer } from "../../player/kernel";
import type { Rect } from "../geometry";

const ZERO_RECT: Rect = { x: 0, y: 0, w: 0, h: 0 };

const fed = (over: Partial<FederatedLike> = {}): FederatedLike => ({
  type: "pointerdown",
  pointerId: 7,
  pointerType: "mouse",
  pressure: 0.5,
  globalX: 12,
  globalY: 34,
  timeStamp: 99,
  ...over,
});

// --- toPointerSample (pure, no Pixi) ----------------------------------------

describe("toPointerSample — pure federated → scene mapping", () => {
  it("maps globalX/globalY to scene pos (rect at origin)", () => {
    const s = toPointerSample(fed({ globalX: 12, globalY: 34 }), ZERO_RECT);
    expect(s.pos).toEqual({ x: 12, y: 34 });
  });

  it("subtracts a non-zero rect origin from global coords", () => {
    const s = toPointerSample(fed({ globalX: 50, globalY: 60 }), { x: 10, y: 20, w: 0, h: 0 });
    expect(s.pos).toEqual({ x: 40, y: 40 });
  });

  it("derives phase from the federated event type", () => {
    expect(toPointerSample(fed({ type: "pointerdown" }), ZERO_RECT).phase).toBe("down");
    expect(toPointerSample(fed({ type: "pointermove" }), ZERO_RECT).phase).toBe("move");
    expect(toPointerSample(fed({ type: "pointerup" }), ZERO_RECT).phase).toBe("up");
    expect(toPointerSample(fed({ type: "pointerupoutside" }), ZERO_RECT).phase).toBe("up");
    expect(toPointerSample(fed({ type: "pointercancel" }), ZERO_RECT).phase).toBe("cancel");
  });

  it("falls back to 'move' for an unknown type", () => {
    expect(toPointerSample(fed({ type: "wheel" }), ZERO_RECT).phase).toBe("move");
  });

  it("passes pointerType through (touch / pen / mouse)", () => {
    expect(toPointerSample(fed({ pointerType: "touch" }), ZERO_RECT).pointerType).toBe("touch");
    expect(toPointerSample(fed({ pointerType: "pen" }), ZERO_RECT).pointerType).toBe("pen");
    expect(toPointerSample(fed({ pointerType: "mouse" }), ZERO_RECT).pointerType).toBe("mouse");
  });

  it("coerces an unrecognized pointerType to 'mouse'", () => {
    expect(toPointerSample(fed({ pointerType: "kinect" }), ZERO_RECT).pointerType).toBe("mouse");
  });

  it("defaults pressure to 0 when the device reports none", () => {
    // pressure undefined on the event → 0 (the 'full press' sentinel)
    const ev = fed();
    // simulate a device with no pressure channel
    (ev as { pressure?: number }).pressure = undefined;
    expect(toPointerSample(ev, ZERO_RECT).pressure).toBe(0);
  });

  it("passes pointerId and timeStamp through", () => {
    const s = toPointerSample(fed({ pointerId: 42, timeStamp: 1234 }), ZERO_RECT);
    expect(s.pointerId).toBe(42);
    expect(s.timeStamp).toBe(1234);
  });
});

// --- render smoke (mocked @pixi/react) --------------------------------------

const entity = (over: Partial<Entity> = {}): Entity => ({
  id: "e1",
  kind: "counter",
  pos: { x: 40, y: 40 },
  shape: { type: "circle", r: 16 },
  draggable: true,
  occupies: null,
  a11yLabel: "counter one",
  tabIndexOrder: 0,
  ...over,
});

const snap = (over: Partial<SnapTarget> = {}): SnapTarget => ({
  id: "s1",
  pos: { x: 120, y: 40 },
  radius: 24,
  capacity: 1,
  occupants: [],
  accepts: ["counter"],
  a11yLabel: "cell 1",
  ...over,
});

function makeScene(entities: Entity[], snaps: SnapTarget[]): Scene {
  const deriveAnswer = (): Answer => ({ kind: "count", value: 0 });
  return createScene({
    entities: new Map(entities.map((e) => [e.id, e])),
    snaps,
    allowPan: false,
    deriveAnswer,
  });
}

const noopHandlers = {
  onPointerDown: vi.fn(),
  onPointerMove: vi.fn(),
  onPointerUp: vi.fn(),
  onPointerCancel: vi.fn(),
};

describe("PixiBackend — render smoke (mocked Pixi)", () => {
  it("mounts without throwing and renders the Application", () => {
    render(
      <PixiBackend
        scene={makeScene([entity()], [snap()])}
        version={0}
        pointerHandlers={noopHandlers}
        reducedMotion={false}
      />,
    );
    expect(screen.getByTestId("pixi-application")).toBeInTheDocument();
  });

  it("marks the canvas host aria-hidden (AT never sees the canvas)", () => {
    render(
      <PixiBackend
        scene={makeScene([entity()], [snap()])}
        version={0}
        pointerHandlers={noopHandlers}
        reducedMotion
      />,
    );
    expect(screen.getByTestId("pixi-canvas")).toHaveAttribute("aria-hidden", "true");
  });

  it("mounts cleanly under StrictMode double-mount", () => {
    expect(() =>
      render(
        <StrictMode>
          <PixiBackend
            scene={makeScene([entity()], [snap()])}
            version={0}
            pointerHandlers={noopHandlers}
            reducedMotion={false}
          />
        </StrictMode>,
      ),
    ).not.toThrow();
  });

  it("renders across a variety of entity kinds without throwing", () => {
    const kinds: Entity["kind"][] = ["counter", "weight", "unit", "rod", "marker", "key", "slot"];
    const entities = kinds.map((kind, i) =>
      entity({ id: `e${i}`, kind, pos: { x: 20 * i, y: 20 }, draggable: kind !== "slot" }),
    );
    expect(() =>
      render(
        <PixiBackend
          scene={makeScene(entities, [snap()])}
          version={3}
          pointerHandlers={noopHandlers}
          reducedMotion={false}
        />,
      ),
    ).not.toThrow();
  });
});
