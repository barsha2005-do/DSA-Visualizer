import type { AlgorithmInfo, Step, StepKind, TreeInput, TreeNode, TreeView } from "../types.js";
import { source } from "./source.js";

/** Values are unique in the tree, so nodes point to each other by value. */
type Nodes = Map<number, TreeNode>;

class Recorder {
  readonly steps: Step[] = [];
  private comparisons = 0;

  constructor(private readonly nodes: Nodes, private readonly at: (name: string) => number) {}

  step(kind: StepKind, line: string, note: string, view: Partial<Omit<TreeView, "type" | "nodes">> = {}) {
    if (kind === "compare") this.comparisons++;
    this.steps.push({
      line: this.at(line),
      kind,
      note,
      counts: { Comparisons: this.comparisons, Nodes: this.nodes.size },
      view: structuredClone({
        type: "tree" as const,
        nodes: [...this.nodes.values()],
        current: null,
        path: [],
        output: [],
        ...view,
      }),
    });
  }
}

/** Inserts a value. `onVisit` sees each node on the way down. */
function insert(nodes: Nodes, root: number | null, value: number, onVisit: (node: number) => void = () => {}) {
  if (root === null) {
    nodes.set(value, { value, left: null, right: null });
    return true;
  }
  let at = root;
  while (true) {
    onVisit(at);
    if (value === at) return false;
    const node = nodes.get(at)!;
    const side = value < at ? "left" : "right";
    const next = node[side];
    if (next === null) {
      node[side] = value;
      nodes.set(value, { value, left: null, right: null });
      return true;
    }
    at = next;
  }
}

function build(values: number[]): Nodes {
  const nodes: Nodes = new Map();
  for (const value of values) insert(nodes, nodes.size ? values[0] : null, value);
  return nodes;
}

type Info = Omit<AlgorithmInfo, "code" | "category">;

function define(info: Info, text: string, walk: (input: TreeInput, at: (name: string) => number) => { steps: Step[]; result: unknown }) {
  const { code, at } = source(text);
  return {
    info: { ...info, category: "tree" as const, code },
    run: (input: TreeInput) => walk(input, at),
  };
}

const bstInsert = define(
  {
    id: "bst-insert",
    name: "BST insert",
    summary: "Adds values one by one: smaller values go left, larger values go right.",
    time: "O(h) per insert, where h is the tree height",
    space: "O(h)",
  },
  `
function insert(root, value) {
  if (root === null) {
    return { value, left: null, right: null }; //@place
  }
  if (value < root.value) { //@compare
    root.left = insert(root.left, value);
  } else if (value > root.value) {
    root.right = insert(root.right, value);
  }
  return root; //@done
}`,
  ({ values }, at) => {
    const nodes: Nodes = new Map();
    const r = new Recorder(nodes, at);
    for (const value of values) {
      const path: number[] = [];
      const added = insert(nodes, nodes.size ? values[0] : null, value, (node) => {
        path.push(node);
        const note =
          value === node
            ? `${value} is already in the tree.`
            : `${value} is ${value < node ? "less" : "greater"} than ${node}, so go ${value < node ? "left" : "right"}.`;
        r.step("compare", "compare", note, { current: node, path });
      });
      if (added) r.step("move", "place", path.length ? `Empty spot found. Insert ${value} under ${path.at(-1)}.` : `The tree is empty, so ${value} becomes the root.`, { current: value, path });
      else r.step("info", "done", `Nothing to insert for ${value}.`, { path });
    }
    r.step("visit", "done", `All done. The tree has ${nodes.size} ${nodes.size === 1 ? "node" : "nodes"}.`);
    return { steps: r.steps, result: [...nodes.values()] };
  },
);

const bstSearch = define(
  {
    id: "bst-search",
    name: "BST search",
    summary: "Looks for a value, skipping a whole side of the tree at every node.",
    time: "O(h), where h is the tree height",
    space: "O(1)",
    needsTarget: true,
  },
  `
function search(root, target) {
  let node = root; //@start
  while (node !== null) {
    if (target === node.value) return true; //@check
    node = target < node.value ? node.left : node.right; //@go
  }
  return false; //@missing
}`,
  ({ values, target = 0 }, at) => {
    const nodes = build(values);
    const r = new Recorder(nodes, at);
    const path: number[] = [];
    let node: number | null = values[0];
    r.step("info", "start", `Look for ${target}, starting at the root.`, { current: node });
    while (node !== null) {
      path.push(node);
      r.step("compare", "check", target === node ? `${target} equals ${node}.` : `${target} is not ${node}.`, { current: node, path });
      if (target === node) {
        r.step("visit", "check", `Found ${target} after checking ${path.length} of ${nodes.size} nodes.`, { current: node, path });
        return { steps: r.steps, result: true };
      }
      const side: "left" | "right" = target < node ? "left" : "right";
      const next: number | null = nodes.get(node)![side];
      r.step("move", "go", `${target} is ${side === "left" ? "less" : "greater"} than ${node}, so go ${side}${next === null ? ", but nothing is there" : ""}.`, { current: next, path });
      node = next;
    }
    r.step("info", "missing", `${target} is not in the tree. Checked ${path.length} of ${nodes.size} nodes.`, { path });
    return { steps: r.steps, result: false };
  },
);

const inorder = define(
  {
    id: "bst-inorder",
    name: "Inorder traversal",
    summary: "Visits left side, node, right side. On a BST that gives the values in sorted order.",
    time: "O(n)",
    space: "O(h)",
  },
  `
function inorder(node, output = []) {
  if (node === null) return output;
  inorder(node.left, output); //@left
  output.push(node.value); //@visit
  inorder(node.right, output); //@right
  return output; //@done
}`,
  ({ values }, at) => {
    const nodes = build(values);
    const r = new Recorder(nodes, at);
    const path: number[] = [];
    const output: number[] = [];
    const walk = (value: number) => {
      const { left, right } = nodes.get(value)!;
      path.push(value);
      r.step("info", "left", left === null ? `${value} has no left child.` : `Before ${value}, visit its left side.`, { current: value, path, output });
      if (left !== null) walk(left);
      output.push(value);
      r.step("visit", "visit", `Visit ${value}.`, { current: value, path, output });
      if (right !== null) {
        r.step("move", "right", `Now visit the right side of ${value}.`, { current: value, path, output });
        walk(right);
      }
      path.pop();
    };
    walk(values[0]);
    r.step("visit", "done", `Finished. The output is in sorted order.`, { output });
    return { steps: r.steps, result: output };
  },
);

export const treeAlgorithms = [bstInsert, bstSearch, inorder];
