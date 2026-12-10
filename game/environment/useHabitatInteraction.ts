/**
 * Stateful coordinator binding a living landscape painting and its resident cast animals into one
 * reactive ecosystem: pointer taps inject live ripples + breezes, ambient wind gusts sweep the
 * biome periodically, and disturbed animals trigger ecological states + bounce ripples back into water/leaves.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import type { CharacterState } from "../characters/types";
import { biomeFor, computeAmbientGust } from "./biomes";
import { type DisturbanceSource, reactionForDisturbance, type WorldRipple } from "./habitat";

export interface HabitatResident {
  readonly id: string;
  readonly u: number;
  readonly v: number;
}

export interface ActiveReaction {
  readonly state: CharacterState;
  readonly pulse: number;
  readonly until: number;
}

const MAX_RIPPLES = 4;
const RIPPLE_TTL_MS = 2200;
const REACTION_MS = 1800;

export function useHabitatInteraction(biomeId: string, residents: readonly HabitatResident[], still: boolean) {
  const ripplesRef = useRef<WorldRipple[]>([]);
  const gustRef = useRef(biomeFor(biomeId).windBase);
  const residentsRef = useRef(residents);
  residentsRef.current = residents;
  const nextRippleId = useRef(1);
  const pulseCounter = useRef(1);
  const [gust, setGust] = useState(gustRef.current);
  const [phase, setPhase] = useState(0);
  const [reactions, setReactions] = useState<Readonly<Record<string, ActiveReaction>>>({});

  const emitRipple = useCallback((u: number, v: number, strength: number, now: number) => {
    const fresh: WorldRipple = {
      id: nextRippleId.current++,
      u: Math.max(0, Math.min(1, u)),
      v: Math.max(0, Math.min(1, v)),
      startedAtMs: now,
      strength: Math.max(0.1, Math.min(1.2, strength)),
    };
    const alive = ripplesRef.current.filter((r) => now - r.startedAtMs < RIPPLE_TTL_MS);
    ripplesRef.current = [...alive.slice(-(MAX_RIPPLES - 1)), fresh];
  }, []);

  const emitDisturbance = useCallback(
    (u: number, v: number, source: DisturbanceSource, targetAnimalId?: string) => {
      if (still) return;
      const now = performance.now();
      emitRipple(u, v, source === "gust" ? 0.65 : 1.0, now);
      if (source === "gust") gustRef.current = Math.min(1.45, biomeFor(biomeId).windBase + biomeFor(biomeId).windGustAmp);
      else gustRef.current = Math.min(1.35, gustRef.current + 0.35);
      if (residentsRef.current.length === 0) return;
      setGust(gustRef.current);

      const updates: Record<string, ActiveReaction> = {};
      for (const r of residentsRef.current) {
        if (targetAnimalId && source === "animal" && r.id !== targetAnimalId) continue;
        const dist = targetAnimalId === r.id ? 0 : Math.hypot(u - r.u, v - r.v);
        const rx = reactionForDisturbance(r.id, biomeId, dist, source);
        if (!rx) continue;
        updates[r.id] = { state: rx.state, pulse: pulseCounter.current++, until: now + REACTION_MS };
        if (source === "tap" && rx.rippleStrength > 0.4 && dist > 0.05) {
          emitRipple(r.u, r.v, rx.rippleStrength, now + 90);
        }
      }
      if (Object.keys(updates).length > 0) {
        setReactions((prev) => ({ ...prev, ...updates }));
      }
    },
    [biomeId, emitRipple, still],
  );

  // Ambient weather pulse + home-motion clock (~8 Hz when active, zero timers when reduced motion/calm).
  useEffect(() => {
    if (still) {
      ripplesRef.current = [];
      setReactions((prev) => (Object.keys(prev).length === 0 ? prev : {}));
      const base = biomeFor(biomeId).windBase;
      gustRef.current = base;
      setGust((prev) => (prev === base ? prev : base));
      return;
    }
    const climate = biomeFor(biomeId);
    let lastGustTrigger = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const tSec = now / 1000;
      const baseGust = computeAmbientGust(climate, tSec);
      gustRef.current = gustRef.current * 0.85 + baseGust * 0.15;

      if (residentsRef.current.length > 0) {
        setGust(gustRef.current);
        setPhase(tSec);

        setReactions((prev) => {
          let expired = false;
          for (const k of Object.keys(prev)) {
            if (prev[k].until <= now) {
              expired = true;
              break;
            }
          }
          if (!expired) return prev;
          const next: Record<string, ActiveReaction> = {};
          for (const [k, val] of Object.entries(prev)) {
            if (val.until > now) next[k] = val;
          }
          return next;
        });
      }

      if (now - lastGustTrigger > climate.gustPeriodSec * 1000) {
        lastGustTrigger = now;
        emitDisturbance(0.5, 0.35, "gust");
      }
    }, 125);
    return () => window.clearInterval(timer);
  }, [biomeId, emitDisturbance, still]);

  return { ripplesRef, gustRef, gust, phase, reactions, emitDisturbance };
}
