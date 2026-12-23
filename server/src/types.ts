export type Category = "sorting" | "graph" | "tree";

/** What happened in a step. The web app picks colours from this. */
export type StepKind = "compare" | "move" | "visit" | "info";

export interface SortingInput {
  values: number[];
}

export interface Edge {
  from: string;
  to: string;
  weight: number;
}

export interface GraphInput {
  edges: Edge[];
  start: string;
}

export interface TreeInput {
  values: number[];
  target?: number;
}

/** `order[i]` is the index, in the original input, of the item now at position i. */
export interface SortingView {
  type: "sorting";
  order: number[];
  active: number[];
  settled: number[];
  /** Inclusive start and end of the part being worked on. */
  range: [number, number] | null;
}

export interface GraphView {
  type: "graph";
  current: string | null;
  done: string[];
  /** Queue, call stack, or open set, depending on the algorithm. */
  frontier: string[];
  edge: [string, string] | null;
  tree: [string, string][];
  dist: Record<string, number> | null;
}

export interface TreeNode {
  value: number;
  left: number | null;
  right: number | null;
}

export interface TreeView {
  type: "tree";
  nodes: TreeNode[];
  current: number | null;
  path: number[];
  output: number[];
}

export type View = SortingView | GraphView | TreeView;

export interface Step {
  /** 1-based line in the displayed code. */
  line: number;
  kind: StepKind;
  note: string;
  counts: Record<string, number>;
  view: View;
}

export interface AlgorithmInfo {
  id: string;
  name: string;
  category: Category;
  summary: string;
  time: string;
  space: string;
  /** Label for GraphView.frontier. */
  frontierLabel?: string;
  needsTarget?: boolean;
  code: string[];
}

export interface Trace {
  algorithm: AlgorithmInfo;
  steps: Step[];
  result: unknown;
}
