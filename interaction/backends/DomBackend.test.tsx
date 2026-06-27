import { describe, it, expect, vi } from "vitest";
import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import DomBackend from "./DomBackend";
import type { DomBackendProps } from "./backend";
import {
  createScene,
  moveEntityToSnap,
  type Entity,
  type Scene,
  type SnapTarget,
} from "../scene";
import type { Answer } from "../../player/kernel";

const noAnswer = (): Answer => ({ kind: "count", value: 0 });

const entity = (over: Partial<Entity> = {}): Entity => ({
  id: "e1",
  kind: "unit",
  pos: { x: 0, y: 0 },
  shape: { type: "circle", r: 10 },
  draggable: true,
  occupies: null,
  a11yLabel: "counter one",
  tabIndexOrder: 0,
  ...over,
});

const snap = (over: Partial<SnapTarget> = {}): SnapTarget => ({
  id: "s1",
  pos: { x: 0, y: 0 },
  radius: 20,
  capacity: 1,
  occupants: [],
  accepts: ["unit"],
  a11yLabel: "cell 1",
  ...over,
});

const scene = (entities: Entity[], snaps: SnapTarget[] = []): Scene =>
  createScene({
    entities: new Map(entities.map((e) => [e.id, e])),
    snaps,
    allowPan: false,
    deriveAnswer: noAnswer,
  });

function setup(over: Partial<DomBackendProps> = {}) {
  const s = over.scene ?? scene([entity()], [snap()]);
  const onMoveToSnap = over.onMoveToSnap ?? vi.fn();
  const props: DomBackendProps = {
    scene: s,
    version: s.version,
    onMoveToSnap,
    reducedMotion: true,
    ...over,
  };
  const utils = render(<DomBackend {...props} />);
  return { ...utils, scene: s, onMoveToSnap, props };
}

describe("DomBackend — accessible mirror", () => {
  it("renders one focusable button per draggable entity, carrying its a11yLabel", () => {
    setup({ scene: scene([entity({ id: "a", a11yLabel: "counter A" }), entity({ id: "b", a11yLabel: "counter B" })]) });
    expect(screen.getByRole("button", { name: "counter A" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "counter B" })).toBeInTheDocument();
  });

  it("exposes the root with data-testid=dom-mirror as a labelled group", () => {
    setup();
    const root = screen.getByTestId("dom-mirror");
    expect(root).toBeInTheDocument();
    expect(root).toHaveAttribute("role", "group");
    expect(root).toHaveAttribute("aria-label");
  });

  it("does NOT render a non-draggable entity as an interactive node", () => {
    setup({ scene: scene([entity({ id: "fixed", draggable: false, a11yLabel: "fixed slot" })]) });
    expect(screen.queryByRole("button", { name: "fixed slot" })).not.toBeInTheDocument();
  });

  it("structural guard: every entity button has a non-empty aria-label (never color-only)", () => {
    setup({ scene: scene([entity({ id: "a" }), entity({ id: "b", a11yLabel: "counter two" })], [snap()]) });
    const buttons = screen.getAllByTestId("entity-node");
    expect(buttons.length).toBeGreaterThan(0);
    for (const btn of buttons) {
      const label = btn.getAttribute("aria-label");
      expect(label).toBeTruthy();
      expect((label ?? "").length).toBeGreaterThan(0);
    }
  });

  it("renders an addressable region per snap with occupancy text (empty vs filled)", () => {
    const filled = entity({ id: "e1", occupies: "s1", pos: { x: 0, y: 0 } });
    const s = scene([filled], [snap({ id: "s1", occupants: ["e1"], a11yLabel: "cell 1" })]);
    setup({ scene: s, version: s.version });
    const region = screen.getByTestId("snap-s1");
    expect(region).toHaveAttribute("data-snap-id", "s1");
    expect(region.textContent).toMatch(/filled/i);
  });

  it("snap region reports empty when unoccupied", () => {
    setup({ scene: scene([entity()], [snap({ id: "s1", occupants: [] })]) });
    expect(screen.getByTestId("snap-s1").textContent).toMatch(/empty/i);
  });

  it("orders entity buttons by tabIndexOrder", () => {
    setup({
      scene: scene([
        entity({ id: "second", a11yLabel: "second", tabIndexOrder: 5 }),
        entity({ id: "first", a11yLabel: "first", tabIndexOrder: 1 }),
      ]),
    });
    const nodes = screen.getAllByTestId("entity-node");
    expect(nodes[0]).toHaveAttribute("aria-label", "first");
    expect(nodes[1]).toHaveAttribute("aria-label", "second");
  });

  it("has a visually-hidden polite live region", () => {
    const { container } = setup();
    const live = container.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    expect(live).toHaveClass("sr-only");
  });

  it("surfaces an explicit liveMessage in the live region", () => {
    const { container } = setup({ liveMessage: "counter placed in cell 4; 4 of 10" });
    const live = container.querySelector('[aria-live="polite"]');
    expect(live?.textContent).toContain("counter placed in cell 4; 4 of 10");
  });

  it("keyboard: focusing an entity, pressing an Arrow toward a snap, then Enter moves it into the snap", async () => {
    const user = userEvent.setup();
    // entity at origin; snap to the right. ArrowRight should pick the right-hand snap.
    const e = entity({ id: "e1", pos: { x: 0, y: 0 }, a11yLabel: "counter one" });
    const right = snap({ id: "sRight", pos: { x: 100, y: 0 }, a11yLabel: "right cell" });
    const left = snap({ id: "sLeft", pos: { x: -100, y: 0 }, a11yLabel: "left cell" });
    const s = scene([e], [left, right]);
    const onMoveToSnap = vi.fn((eid: string, sid: string) => moveEntityToSnap(s, eid, sid));

    setup({ scene: s, onMoveToSnap });

    const btn = screen.getByRole("button", { name: "counter one" });
    btn.focus();
    await user.keyboard("{Enter}"); // pick up
    await user.keyboard("{ArrowRight}"); // choose nearest snap to the right
    await user.keyboard("{Enter}"); // drop

    expect(onMoveToSnap).toHaveBeenCalledWith("e1", "sRight");
  });

  it("keyboard drag updates occupancy text after the move (re-render via version bump)", async () => {
    const user = userEvent.setup();
    const e = entity({ id: "e1", pos: { x: 0, y: 0 }, a11yLabel: "counter one" });
    const right = snap({ id: "sRight", pos: { x: 100, y: 0 }, a11yLabel: "right cell" });
    const s = scene([e], [right]);

    // Drive a controlled re-render: parent owns version, applies the move, re-renders.
    function Harness() {
      const [version, setVersion] = useState(s.version);
      const onMoveToSnap = (eid: string, sid: string) => {
        moveEntityToSnap(s, eid, sid);
        setVersion(s.version);
      };
      return (
        <DomBackend scene={s} version={version} onMoveToSnap={onMoveToSnap} reducedMotion />
      );
    }

    render(<Harness />);
    expect(screen.getByTestId("snap-sRight").textContent).toMatch(/empty/i);

    const btn = screen.getByRole("button", { name: "counter one" });
    btn.focus();
    await user.keyboard("{Enter}");
    await user.keyboard("{ArrowRight}");
    await user.keyboard("{Enter}");

    expect(within(screen.getByTestId("snap-sRight")).getByText(/filled/i)).toBeInTheDocument();
  });
});
