import { useEffect, useState } from "react";
import type { Activity } from "../core/types";
import { ActivityPlayer } from "../player/ActivityPlayer";
import { registerRenderer } from "../player/registry";
import { useReducedMotion } from "../a11y/motion";
import TenFrame from "../manipulatives/TenFrame";
import NumberLine from "../manipulatives/NumberLine";
import BaseTenBlocks from "../manipulatives/BaseTenBlocks";
import BalanceScale from "../manipulatives/BalanceScale";
import Counters from "../manipulatives/Counters";
import { createSession, type Session } from "./session";

// Register the renderers this build ships with. Adding a manipulative = one line
// here + one renderer component (spec §7). M3 wires the remaining five activity
// types; fact_recall/make_ten share existing renderers' interaction shapes.
registerRenderer("ten_frame_build", TenFrame);
registerRenderer("number_line_jump", NumberLine);
registerRenderer("base_ten_compose", BaseTenBlocks);
registerRenderer("balance_equation", BalanceScale);
registerRenderer("compare_quantity", Counters);

export default function App() {
  const reducedMotion = useReducedMotion();
  const [session, setSession] = useState<Session | null>(null);
  const [activity, setActivity] = useState<Activity | null>(null);

  useEffect(() => {
    let live = true;
    let created: Session | null = null;
    createSession().then((s) => {
      if (!live) {
        s.close();
        return;
      }
      created = s;
      setSession(s);
      setActivity(s.current());
    });
    return () => {
      live = false;
      created?.close();
    };
  }, []);

  if (!session) {
    return <main className="p-8 text-base">Loading…</main>;
  }
  if (!activity) {
    return (
      <main className="p-8 text-base" role="status">
        <span aria-hidden="true">🎉 </span>All done for now — great work!
      </main>
    );
  }

  async function handleComplete() {
    await session!.submit({ correct: true });
    setActivity(session!.current());
  }

  return (
    <main className="p-8">
      <ActivityPlayer
        key={activity.id}
        activity={activity}
        reducedMotion={reducedMotion}
        onComplete={handleComplete}
      />
    </main>
  );
}
