import gsap from "gsap";
import { useLayoutEffect, useRef } from "react";
import type { SortingView, StepKind } from "@/lib/types";
import { useTweenTime } from "./motion";

export function BarsView({ view, values, kind }: { view: SortingView; values: number[]; kind: StepKind }) {
  const bars = useRef<(HTMLDivElement | null)[]>([]);
  const placed = useRef(false);
  const duration = useTweenTime();
  const max = Math.max(...values, 1);

  // Each bar keeps its own element for the whole run. Only its slot changes.
  useLayoutEffect(() => {
    view.order.forEach((id, slot) => {
      gsap.to(bars.current[id], {
        xPercent: slot * 100,
        duration: placed.current ? duration : 0,
        ease: "power2.inOut",
        overwrite: true,
      });
    });
    placed.current = true;
  }, [view.order, duration]);

  const slotOf = new Map(view.order.map((id, slot) => [id, slot]));
  return (
    <div className={`bars ${values.length > 18 ? "bars-dense" : ""}`} role="img" aria-label={`Array: ${view.order.map((id) => values[id]).join(", ")}`}>
      {values.map((value, id) => {
        const slot = slotOf.get(id)!;
        const state = view.active.includes(slot) ? kind : view.settled.includes(slot) ? "settled" : "idle";
        const outside = view.range !== null && state === "idle" && (slot < view.range[0] || slot > view.range[1]);
        return (
          <div key={id} ref={(el) => void (bars.current[id] = el)} className="bar" data-state={state} data-outside={outside} style={{ width: `${100 / values.length}%` }}>
            <span className="bar-value">{value}</span>
            <div className="bar-fill" style={{ height: `${2 + (value / max) * 86}%` }} />
          </div>
        );
      })}
    </div>
  );
}
