import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";

const app = createApp();
const post = (body: object) => request(app).post("/api/trace").send(body);
const edge = (from: string, to: string, weight = 1) => ({ from, to, weight });

describe("API", () => {
  it("lists algorithms without line markers in the code", async () => {
    const res = await request(app).get("/api/algorithms").expect(200);
    expect(res.body.algorithms).toHaveLength(11);
    expect(JSON.stringify(res.body)).not.toContain("//@");
  });

  it("returns a trace whose lines all exist in the code", async () => {
    const res = await post({ algorithm: "merge-sort", input: { values: [3, 1, 2] } }).expect(200);
    expect(res.body.result).toEqual([1, 2, 3]);
    for (const step of res.body.steps) {
      expect(step.line).toBeGreaterThanOrEqual(1);
      expect(step.line).toBeLessThanOrEqual(res.body.algorithm.code.length);
    }
  });

  it.each([
    ["too few values", "quick-sort", { values: [1] }, "Enter at least 2 values."],
    ["too many values", "quick-sort", { values: Array(31).fill(1) }, "Enter at most 30 values."],
    ["out-of-range values", "quick-sort", { values: [1, 1000] }, "Use numbers from 0 to 999."],
    ["unknown start node", "bfs", { edges: [edge("A", "B")], start: "Z" }, "Start node Z is not in any edge."],
    ["repeated edges", "bfs", { edges: [edge("A", "B"), edge("B", "A")], start: "A" }, "Each pair of nodes can only have one edge."],
    ["self loops", "bfs", { edges: [edge("A", "A")], start: "A" }, "An edge must join two different nodes."],
    ["missing target", "bst-search", { values: [1] }, "Enter a value to find."],
  ])("rejects %s", async (_name, algorithm, input, error) => {
    const res = await post({ algorithm, input }).expect(400);
    expect(res.body.error).toBe(error);
  });

  it("rejects unknown algorithms, missing bodies, and malformed JSON", async () => {
    await post({ algorithm: "bogo-sort", input: {} }).expect(404);
    await request(app).post("/api/trace").expect(400);
    await request(app).post("/api/trace").type("json").send("{").expect(400);
  });
});
