import { describe, expect, it } from "vitest";
import { parseEdges, parseValues } from "./parse";

describe("parseValues", () => {
  it("accepts commas, spaces, and line breaks", () => {
    expect(parseValues(" 5, 2\n9,,1 ")).toEqual([5, 2, 9, 1]);
    expect(parseValues("")).toEqual([]);
  });
  it("names the part it can't read", () => {
    expect(() => parseValues("1, x2")).toThrow('"x2" is not a number');
  });
});

describe("parseEdges", () => {
  it("reads weights and defaults to 1", () => {
    expect(parseEdges("A-B:4, B-C")).toEqual([
      { from: "A", to: "B", weight: 4 },
      { from: "B", to: "C", weight: 1 },
    ]);
  });
  it("names the part it can't read", () => {
    expect(() => parseEdges("A-B:4, B>C")).toThrow('Can\'t read "B>C"');
  });
});
