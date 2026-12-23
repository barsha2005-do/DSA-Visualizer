import type { Edge, GraphView as View, StepKind } from "@/lib/types";

const W = 640;
const H = 400;
const R = 23;

const same = (a: [string, string], from: string, to: string) => (a[0] === from && a[1] === to) || (a[0] === to && a[1] === from);

export function GraphView({ view, edges, kind }: { view: View; edges: Edge[]; kind: StepKind }) {
  const names = [...new Set(edges.flatMap((e) => [e.from, e.to]))].sort();
  const at = new Map(
    names.map((name, i) => {
      const angle = (i / names.length) * 2 * Math.PI - Math.PI / 2;
      return [name, { x: W / 2 + Math.cos(angle) * (W / 2 - 60), y: H / 2 + 8 + Math.sin(angle) * (H / 2 - 52) }];
    }),
  );
  const weighted = view.dist !== null;

  return (
    <svg className="diagram" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Graph. Visited: ${view.done.join(", ") || "none"}`}>
      {edges.map(({ from, to }) => {
        const [a, b] = [at.get(from)!, at.get(to)!];
        const state = view.edge && same(view.edge, from, to) ? kind : view.tree.some((t) => same(t, from, to)) ? "settled" : "idle";
        return <line key={`${from}-${to}`} className="edge" data-state={state} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
      })}
      {weighted &&
        edges.map(({ from, to, weight }) => {
          const [a, b] = [at.get(from)!, at.get(to)!];
          // Off-centre, so labels don't pile up where edges cross in the middle.
          const [x, y] = [a.x + (b.x - a.x) * 0.38, a.y + (b.y - a.y) * 0.38];
          return (
            <g key={`${from}-${to}`} className="weight">
              <rect x={x - 14} y={y - 11} width={28} height={22} rx={6} />
              <text x={x} y={y}>{weight}</text>
            </g>
          );
        })}
      {names.map((name) => {
        const { x, y } = at.get(name)!;
        const state = name === view.current ? "current" : view.done.includes(name) ? "settled" : view.frontier.includes(name) ? "waiting" : "idle";
        return (
          <g key={name} className="node" data-state={state}>
            <circle cx={x} cy={y} r={R} />
            <text x={x} y={y}>{name}</text>
            {weighted && (
              <text className="node-distance" x={x} y={y > H / 2 + 8 ? y + R + 14 : y - R - 13}>
                {view.dist![name] ?? "∞"}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
