import type { ComponentType } from "react";
import type { ActivityType } from "../core/types";
import type { RendererProps } from "./kernel";

/**
 * Maps an activity `type` to the React component that renders it. Adding a new
 * activity kind = register one renderer here; the engine never changes (spec §7).
 */
const registry = new Map<ActivityType, ComponentType<RendererProps>>();

export function registerRenderer(type: ActivityType, component: ComponentType<RendererProps>): void {
  registry.set(type, component);
}

/** The renderer for a type, or null if none is registered (caller renders a fallback, spec §17). */
export function getRenderer(type: ActivityType): ComponentType<RendererProps> | null {
  return registry.get(type) ?? null;
}

/** Test/HMR aid — clear all registrations. */
export function clearRenderers(): void {
  registry.clear();
}
