import type { Edge } from "./types";

/** Reads "5, 2 9" as numbers. Range checks happen on the server. */
export function parseValues(text: string): number[] {
  const parts = text.split(/[\s,]+/).filter(Boolean);
  for (const part of parts) {
    if (!/^-?\d+(\.\d+)?$/.test(part)) throw new Error(`"${part}" is not a number. Separate values with commas.`);
  }
  return parts.map(Number);
}

/** Reads "A-B:4, B-C" as edges. A missing weight means 1. */
export function parseEdges(text: string): Edge[] {
  return text
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((part) => {
      const match = part.match(/^([A-Za-z0-9]+)-([A-Za-z0-9]+)(?::(\d+))?$/);
      if (!match) throw new Error(`Can't read "${part}". Write edges like A-B:4.`);
      return { from: match[1], to: match[2], weight: Number(match[3] ?? 1) };
    });
}
