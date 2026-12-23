import gsap from "gsap";
import { useLayoutEffect, useRef } from "react";
import type { TreeNode, TreeView as View } from "@/lib/types";
import { useTweenTime } from "./motion";

interface Spot {
  x: number;
  y: number;
  parent: number | null;
}

/** x follows sorted order and y follows depth, so branches never cross. */
function layout(nodes: TreeNode[]) {
  const byValue = new Map(nodes.map((n) => [n.value, n]));
  const spots = new Map<number, Spot>();
  let column = 0;
  let depth = 0;
  const place = (value: number | null, level: number, parent: number | null) => {
    if (value === null) return;
    const node = byValue.get(value)!;
    place(node.left, level + 1, value);
    spots.set(value, { x: column++ * 52 + 40, y: level * 68 + 36, parent });
    depth = Math.max(depth, level);
    place(node.right, level + 1, value);
  };
  if (nodes.length > 0) place(nodes[0].value, 0, null);
  return { spots, width: Math.max(column * 52 + 28, 480), height: Math.max(depth * 68 + 72, 300), used: column * 52 + 28 };
}

export function TreeView({ view }: { view: View }) {
  const svg = useRef<SVGSVGElement>(null);
  const known = useRef(new Set<string>());
  const duration = useTweenTime();
  const { spots, width, height, used } = layout(view.nodes);
  const shift = (width - used) / 2;
  const key = JSON.stringify([...spots]);

  useLayoutEffect(() => {
    const seen = new Set<string>();
    const place = (id: string, attr: Record<string, number>) => {
      const el = svg.current?.querySelector(`[data-id="${id}"]`);
      if (!el) return;
      seen.add(id);
      if (known.current.has(id)) gsap.to(el, { attr, duration, ease: "power2.inOut", overwrite: true });
      else {
        gsap.set(el, { attr });
        gsap.fromTo(el, { opacity: 0 }, { opacity: 1, duration });
      }
    };
    for (const [value, { x, y, parent }] of spots) {
      place(`c${value}`, { cx: x + shift, cy: y });
      place(`t${value}`, { x: x + shift, y });
      const up = parent === null ? undefined : spots.get(parent);
      if (up) place(`e${value}`, { x1: up.x + shift, y1: up.y, x2: x + shift, y2: y });
    }
    known.current = seen;
    // `key` stands for the whole layout, which is rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, shift, duration]);

  const values = [...spots.keys()];
  return (
    <svg ref={svg} className="diagram" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Binary search tree with ${values.length} nodes`}>
        {values
          .filter((v) => spots.get(v)!.parent !== null)
          .map((v) => (
            <line key={v} data-id={`e${v}`} className="edge" data-state={view.path.includes(v) && view.path.includes(spots.get(v)!.parent!) ? "compare" : "idle"} />
          ))}
        {values.map((v) => {
          const state = v === view.current ? "current" : view.output.includes(v) ? "settled" : view.path.includes(v) ? "waiting" : "idle";
          return (
            <g key={v} className="node" data-state={state}>
              <circle data-id={`c${v}`} r={21} />
              <text data-id={`t${v}`}>{v}</text>
            </g>
          );
        })}
    </svg>
  );
}
