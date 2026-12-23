import { z } from "zod";
import { graphAlgorithms } from "./algorithms/graph.js";
import { sortingAlgorithms } from "./algorithms/sorting.js";
import { treeAlgorithms } from "./algorithms/tree.js";
import type { AlgorithmInfo, Trace } from "./types.js";

// Limits keep traces small enough to send and simple enough to read on screen.
const value = z.number().int("Use whole numbers.").min(0, "Use numbers from 0 to 999.").max(999, "Use numbers from 0 to 999.");
const nodeName = z.string().regex(/^[A-Za-z0-9]{1,3}$/, "Use 1 to 3 letters or digits for node names.");

const sortingInput = z.object({
  values: z.array(value).min(2, "Enter at least 2 values.").max(30, "Enter at most 30 values."),
});

const graphInput = z
  .object({
    edges: z
      .array(z.object({ from: nodeName, to: nodeName, weight: z.number().int("Use whole-number weights.").min(1, "Use weights from 1 to 99.").max(99, "Use weights from 1 to 99.") }))
      .min(1, "Enter at least 1 edge.")
      .max(30, "Enter at most 30 edges."),
    start: nodeName,
  })
  .superRefine(({ edges, start }, ctx) => {
    const nodes = new Set(edges.flatMap((e) => [e.from, e.to]));
    const pairs = new Set(edges.map((e) => [e.from, e.to].sort().join("-")));
    const fail = (message: string) => ctx.addIssue({ code: "custom", message });
    if (nodes.size > 12) fail("Use at most 12 nodes.");
    if (!nodes.has(start)) fail(`Start node ${start} is not in any edge.`);
    if (pairs.size < edges.length) fail("Each pair of nodes can only have one edge.");
    if (edges.some((e) => e.from === e.to)) fail("An edge must join two different nodes.");
  });

const treeInput = z.object({
  values: z.array(value).min(1, "Enter at least 1 value.").max(20, "Enter at most 20 values."),
  target: value.optional(),
});

interface Entry {
  info: AlgorithmInfo;
  trace(input: unknown): Trace;
}

function entry<T>(schema: z.ZodType<T>, algorithm: { info: AlgorithmInfo; run(input: T): Omit<Trace, "algorithm"> }): Entry {
  return {
    info: algorithm.info,
    trace: (input) => ({ algorithm: algorithm.info, ...algorithm.run(schema.parse(input)) }),
  };
}

const treeInputWithTarget = treeInput.refine((input) => input.target !== undefined, "Enter a value to find.");

const entries: Entry[] = [
  ...sortingAlgorithms.map((a) => entry(sortingInput, a)),
  ...graphAlgorithms.map((a) => entry(graphInput, a)),
  ...treeAlgorithms.map((a) => entry(a.info.needsTarget ? treeInputWithTarget : treeInput, a)),
];

export const algorithms = new Map(entries.map((e) => [e.info.id, e]));
