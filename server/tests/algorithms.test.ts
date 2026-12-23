import { describe, expect, it } from "vitest";
import { toAdjacency } from "../src/algorithms/graph.js";
import { algorithms } from "../src/trace.js";
import type { Edge, GraphInput, SortingView, Trace, TreeNode } from "../src/types.js";

const trace = (id: string, input: unknown): Trace => algorithms.get(id)!.trace(input);
const ids = (category: string) => [...algorithms.values()].filter((a) => a.info.category === category).map((a) => a.info.id);

/** Runs the code shown on screen, so it can't drift from what the trace does. */
const displayed = (id: string) => new Function(`return ${algorithms.get(id)!.info.code.join("\n")}`)();

// Small seeded generator, so a failing case can be repeated.
function random(seed: number) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}

const ascending = (values: number[]) => [...values].sort((a, b) => a - b);

function randomGraph(next: () => number): GraphInput {
  const names = "ABCDEFGH".split("");
  const edges: Edge[] = [];
  names.forEach((from, i) =>
    names.slice(i + 1).forEach((to) => {
      if (next() < 0.35) edges.push({ from, to, weight: 1 + Math.floor(next() * 20) });
    }),
  );
  if (edges.length === 0) edges.push({ from: "A", to: "B", weight: 1 });
  return { edges, start: edges[0].from };
}

describe.each(ids("sorting"))("%s", (id) => {
  const next = random(7);
  const cases = [
    [2, 1],
    [1, 2, 3, 4, 5],
    [5, 4, 3, 2, 1],
    [3, 3, 3],
    [0, 999, 0, 999],
    ...Array.from({ length: 40 }, () => Array.from({ length: 2 + Math.floor(next() * 29) }, () => Math.floor(next() * 60))),
  ];

  it("sorts, and matches the displayed code", () => {
    for (const values of cases) {
      expect(trace(id, { values }).result).toEqual(ascending(values));
      expect(displayed(id)([...values])).toEqual(ascending(values));
    }
  });

  it("never loses a value, and settled positions hold their final value", () => {
    for (const values of cases) {
      const final = ascending(values);
      for (const step of trace(id, { values }).steps) {
        const view = step.view as SortingView;
        expect(ascending(view.order)).toEqual(values.map((_, i) => i));
        for (const p of view.settled) expect(values[view.order[p]]).toBe(final[p]);
      }
    }
  });
});

describe("graph algorithms", () => {
  const next = random(11);
  const graphs = Array.from({ length: 40 }, () => randomGraph(next));

  it.each(ids("graph"))("%s matches the displayed code", (id) => {
    for (const input of graphs) {
      expect(trace(id, input).result).toEqual(displayed(id)(toAdjacency(input), input.start));
    }
  });

  it("dijkstra agrees with Bellman-Ford", () => {
    for (const input of graphs) {
      const dist: Record<string, number> = { [input.start]: 0 };
      for (let round = 0; round < 8; round++) {
        for (const { from, to, weight } of input.edges) {
          dist[to] = Math.min(dist[to] ?? Infinity, (dist[from] ?? Infinity) + weight);
          dist[from] = Math.min(dist[from] ?? Infinity, dist[to] + weight);
        }
      }
      const reachable = Object.fromEntries(Object.entries(dist).filter(([, d]) => d !== Infinity));
      expect(trace("dijkstra", input).result).toEqual(reachable);
    }
  });

  it("bfs visits nodes in order of distance", () => {
    const edges = ["AB", "AC", "BD", "CE", "EF"].map(([from, to]) => ({ from, to, weight: 1 }));
    expect(trace("bfs", { edges, start: "A" }).result).toEqual(["A", "B", "C", "D", "E", "F"]);
    expect(trace("dfs", { edges, start: "A" }).result).toEqual(["A", "B", "D", "C", "E", "F"]);
  });
});

describe("tree algorithms", () => {
  interface Nested { value: number; left: Nested | null; right: Nested | null }
  const nest = (nodes: TreeNode[], value: number | null): Nested | null => {
    if (value === null) return null;
    const node = nodes.find((n) => n.value === value)!;
    return { value, left: nest(nodes, node.left), right: nest(nodes, node.right) };
  };
  const next = random(23);
  const cases = [[5], [4, 4, 4], ...Array.from({ length: 40 }, () => Array.from({ length: 1 + Math.floor(next() * 20) }, () => Math.floor(next() * 50)))];

  it("insert builds the same tree as the displayed code", () => {
    for (const values of cases) {
      const expected = values.reduce((root, v) => displayed("bst-insert")(root, v), null);
      expect(nest(trace("bst-insert", { values }).result as TreeNode[], values[0])).toEqual(expected);
    }
  });

  it("search finds exactly the values that are present", () => {
    for (const values of cases) {
      const root = nest(trace("bst-insert", { values }).result as TreeNode[], values[0]);
      for (let target = 0; target < 50; target += 3) {
        expect(trace("bst-search", { values, target }).result).toBe(values.includes(target));
        expect(displayed("bst-search")(root, target)).toBe(values.includes(target));
      }
    }
  });

  it("inorder returns unique values in sorted order", () => {
    for (const values of cases) {
      const root = nest(trace("bst-insert", { values }).result as TreeNode[], values[0]);
      const expected = ascending([...new Set(values)]);
      expect(trace("bst-inorder", { values }).result).toEqual(expected);
      expect(displayed("bst-inorder")(root)).toEqual(expected);
    }
  });
});
