import type { AlgorithmInfo, GraphInput, GraphView, Step, StepKind } from "../types.js";
import { source } from "./source.js";

export type Adjacency = Record<string, { to: string; weight: number }[]>;

/** Edges work in both directions. Neighbours are visited in name order. */
export function toAdjacency({ edges, start }: GraphInput): Adjacency {
  const graph: Adjacency = { [start]: [] };
  for (const { from, to, weight } of edges) {
    (graph[from] ??= []).push({ to, weight });
    (graph[to] ??= []).push({ to: from, weight });
  }
  for (const list of Object.values(graph)) list.sort((a, b) => a.to.localeCompare(b.to));
  return graph;
}

class Recorder {
  readonly steps: Step[] = [];
  readonly state: Omit<GraphView, "type"> = {
    current: null,
    done: [],
    frontier: [],
    edge: null,
    tree: [],
    dist: null,
  };
  private checked = 0;

  constructor(private readonly at: (name: string) => number) {}

  step(kind: StepKind, line: string, note: string, change: Partial<Omit<GraphView, "type">> = {}) {
    Object.assign(this.state, change);
    if (kind === "compare") this.checked++;
    this.steps.push({
      line: this.at(line),
      kind,
      note,
      counts: { "Nodes visited": this.state.done.length, "Edges checked": this.checked },
      view: structuredClone({ type: "graph", ...this.state }),
    });
  }
}

type Info = Omit<AlgorithmInfo, "code" | "category">;

function define(info: Info, text: string, walk: (graph: Adjacency, start: string, r: Recorder) => unknown) {
  const { code, at } = source(text);
  return {
    info: { ...info, category: "graph" as const, code },
    run(input: GraphInput) {
      const recorder = new Recorder(at);
      const result = walk(toAdjacency(input), input.start, recorder);
      return { steps: recorder.steps, result };
    },
  };
}

const bfs = define(
  {
    id: "bfs",
    name: "Breadth-first search",
    summary: "Visits everything one edge away, then two edges away, and so on, using a queue.",
    time: "O(V + E)",
    space: "O(V)",
    frontierLabel: "Queue",
  },
  `
function bfs(graph, start) {
  const seen = new Set([start]);
  const queue = [start]; //@start
  const order = [];
  while (queue.length > 0) {
    const node = queue.shift(); //@take
    order.push(node);
    for (const { to } of graph[node]) {
      if (!seen.has(to)) { //@check
        seen.add(to);
        queue.push(to); //@add
      }
    }
  }
  return order; //@done
}`,
  (graph, start, r) => {
    const seen = new Set([start]);
    const queue = [start];
    const order: string[] = [];
    const tree: [string, string][] = [];
    r.step("info", "start", `Put ${start} in the queue.`, { frontier: queue });
    while (queue.length > 0) {
      const node = queue.shift()!;
      order.push(node);
      r.step("visit", "take", `Take ${node} from the front of the queue and visit it.`, { current: node, done: order, edge: null });
      for (const { to } of graph[node]) {
        const isNew = !seen.has(to);
        r.step("compare", "check", isNew ? `${to} has not been seen yet.` : `${to} has already been seen. Skip it.`, { edge: [node, to] });
        if (isNew) {
          seen.add(to);
          queue.push(to);
          tree.push([node, to]);
          r.step("move", "add", `Added ${to} to the back of the queue.`, { tree });
        }
      }
    }
    r.step("visit", "done", `The queue is empty. Visit order: ${order.join(", ")}.`, { current: null, edge: null });
    return order;
  },
);

const dfs = define(
  {
    id: "dfs",
    name: "Depth-first search",
    summary: "Follows one path as far as it goes, then backs up and tries the next.",
    time: "O(V + E)",
    space: "O(V)",
    frontierLabel: "Call stack",
  },
  `
function dfs(graph, node, seen = new Set()) {
  seen.add(node); //@visit
  for (const { to } of graph[node]) {
    if (!seen.has(to)) { //@check
      dfs(graph, to, seen); //@go
    }
  }
  return [...seen]; //@done
}`,
  (graph, start, r) => {
    const order: string[] = [];
    const stack: string[] = [];
    const tree: [string, string][] = [];
    const visit = (node: string) => {
      order.push(node);
      stack.push(node);
      r.step("visit", "visit", `Visit ${node}.`, { current: node, done: order, frontier: stack, edge: null });
      for (const { to } of graph[node]) {
        const isNew = !order.includes(to);
        r.step("compare", "check", isNew ? `${to} has not been visited yet.` : `${to} has already been visited. Skip it.`, { current: node, edge: [node, to] });
        if (isNew) {
          tree.push([node, to]);
          r.step("move", "go", `Go deeper, from ${node} to ${to}.`, { tree });
          visit(to);
        }
      }
      stack.pop();
      const parent = stack.at(-1);
      r.step(
        parent ? "info" : "visit",
        "done",
        parent ? `${node} has no neighbours left to try. Back up to ${parent}.` : `Finished. Visit order: ${order.join(", ")}.`,
        { current: parent ?? null, edge: null },
      );
    };
    visit(start);
    return order;
  },
);

const dijkstra = define(
  {
    id: "dijkstra",
    name: "Dijkstra",
    summary: "Finds the shortest distance to every node by always finishing the closest open node next.",
    time: "O(V² + E) with this simple search for the closest node",
    space: "O(V)",
    frontierLabel: "Open nodes",
  },
  `
function dijkstra(graph, start) {
  const dist = { [start]: 0 }; //@start
  const done = new Set();
  while (true) {
    const open = Object.keys(dist).filter((n) => !done.has(n));
    if (open.length === 0) return dist; //@done
    const node = open.reduce((a, b) => (dist[b] < dist[a] ? b : a)); //@take
    done.add(node);
    for (const { to, weight } of graph[node]) {
      const next = dist[node] + weight;
      if (next < (dist[to] ?? Infinity)) { //@check
        dist[to] = next; //@update
      }
    }
  }
}`,
  (graph, start, r) => {
    const dist: Record<string, number> = { [start]: 0 };
    const done: string[] = [];
    const parent: Record<string, string> = {};
    const open = () => Object.keys(dist).filter((n) => !done.includes(n));
    const tree = () => Object.entries(parent).map(([to, from]): [string, string] => [from, to]);
    r.step("info", "start", `The distance to ${start} is 0. Everything else is unknown.`, { dist, frontier: open() });
    while (open().length > 0) {
      const node = open().reduce((a, b) => (dist[b] < dist[a] ? b : a));
      done.push(node);
      r.step("visit", "take", `${node} is the closest open node, at distance ${dist[node]}. That distance is final.`, { current: node, done, frontier: open(), edge: null });
      for (const { to, weight } of graph[node]) {
        const next = dist[node] + weight;
        const known = dist[to];
        const better = next < (known ?? Infinity);
        const sum = `Reaching ${to} through ${node} costs ${dist[node]} + ${weight} = ${next}.`;
        r.step("compare", "check", known === undefined ? `${sum} It is the first route found.` : `${sum} ${better ? `Better than ${known}.` : `No better than ${known}.`}`, { edge: [node, to] });
        if (better) {
          dist[to] = next;
          parent[to] = node;
          r.step("move", "update", `Set the distance to ${to} to ${next}.`, { tree: tree(), frontier: open() });
        }
      }
    }
    r.step("visit", "done", `No open nodes left. Every distance from ${start} is final.`, { current: null, edge: null });
    return dist;
  },
);

export const graphAlgorithms = [bfs, dfs, dijkstra];
