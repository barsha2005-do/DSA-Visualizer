import type { AlgorithmInfo, SortingInput, Step, StepKind } from "../types.js";
import { source } from "./source.js";

/** Holds the array being sorted and records a snapshot for every step. */
class Recorder {
  readonly steps: Step[] = [];
  readonly order: number[];
  readonly settled = new Set<number>();
  range: [number, number] | null = null;
  private comparisons = 0;
  private moves = 0;

  constructor(private readonly values: number[], private readonly at: (name: string) => number) {
    this.order = values.map((_, i) => i);
    this.record("info", 1, `Start with ${values.length} values.`);
  }

  get length() {
    return this.order.length;
  }

  value(position: number) {
    return this.values[this.order[position]];
  }

  compare(line: string, i: number, j: number, note: string) {
    this.comparisons++;
    this.record("compare", this.at(line), note, [i, j]);
  }

  swap(line: string, i: number, j: number, note: string) {
    [this.order[i], this.order[j]] = [this.order[j], this.order[i]];
    this.moves++;
    this.record("move", this.at(line), note, [i, j]);
  }

  /** Overwrites a slice with a new arrangement of the same items. */
  arrange(line: string, from: number, ids: number[], moved: number, active: number[], note: string) {
    this.order.splice(from, ids.length, ...ids);
    this.moves += moved;
    this.record("move", this.at(line), note, active);
  }

  info(line: string, note: string, active: number[] = []) {
    this.record("info", this.at(line), note, active);
  }

  settle(line: string, position: number, note: string) {
    this.settled.add(position);
    this.record("visit", this.at(line), note, [position]);
  }

  finish() {
    this.range = null;
    this.order.forEach((_, i) => this.settled.add(i));
    this.record("visit", this.at("done"), "Every value is in its final place.");
    return { steps: this.steps, result: this.order.map((id) => this.values[id]) };
  }

  private record(kind: StepKind, line: number, note: string, active: number[] = []) {
    this.steps.push({
      line,
      kind,
      note,
      counts: { Comparisons: this.comparisons, Moves: this.moves },
      view: {
        type: "sorting",
        order: [...this.order],
        active,
        settled: [...this.settled],
        range: this.range && [...this.range],
      },
    });
  }
}

type Info = Omit<AlgorithmInfo, "code" | "category">;

function define(info: Info, text: string, sort: (r: Recorder) => void) {
  const { code, at } = source(text);
  return {
    info: { ...info, category: "sorting" as const, code },
    run(input: SortingInput) {
      const recorder = new Recorder(input.values, at);
      sort(recorder);
      return recorder.finish();
    },
  };
}

const bubble = define(
  {
    id: "bubble-sort",
    name: "Bubble sort",
    summary: "Swaps neighbours that are out of order, so the largest value drifts to the end on each pass.",
    time: "O(n²), or O(n) if already sorted",
    space: "O(1)",
  },
  `
function bubbleSort(a) {
  for (let end = a.length - 1; end > 0; end--) {
    let swapped = false;
    for (let i = 0; i < end; i++) {
      if (a[i] > a[i + 1]) { //@compare
        [a[i], a[i + 1]] = [a[i + 1], a[i]]; //@swap
        swapped = true;
      }
    }
    if (!swapped) break; //@pass
  }
  return a; //@done
}`,
  (r) => {
    for (let end = r.length - 1; end > 0; end--) {
      let swapped = false;
      r.range = [0, end];
      for (let i = 0; i < end; i++) {
        const [x, y] = [r.value(i), r.value(i + 1)];
        r.compare("compare", i, i + 1, `Is ${x} greater than ${y}? ${x > y ? "Yes, swap them." : "No, leave them."}`);
        if (x > y) {
          r.swap("swap", i, i + 1, `Swapped ${x} and ${y}.`);
          swapped = true;
        }
      }
      r.settle("pass", end, swapped ? `${r.value(end)} is in its final place.` : "No swaps in this pass, so the array is sorted.");
      if (!swapped) break;
    }
  },
);

const selection = define(
  {
    id: "selection-sort",
    name: "Selection sort",
    summary: "Finds the smallest remaining value and swaps it to the front.",
    time: "O(n²)",
    space: "O(1)",
  },
  `
function selectionSort(a) {
  for (let start = 0; start < a.length - 1; start++) {
    let min = start;
    for (let i = start + 1; i < a.length; i++) {
      if (a[i] < a[min]) min = i; //@compare
    }
    if (min !== start) {
      [a[start], a[min]] = [a[min], a[start]]; //@swap
    }
  } //@pass
  return a; //@done
}`,
  (r) => {
    for (let start = 0; start < r.length - 1; start++) {
      let min = start;
      r.range = [start, r.length - 1];
      for (let i = start + 1; i < r.length; i++) {
        const [x, y] = [r.value(i), r.value(min)];
        r.compare("compare", i, min, x < y ? `${x} is smaller than ${y}, so it is the new minimum.` : `${x} is not smaller than ${y}. Keep ${y} as the minimum.`);
        if (x < y) min = i;
      }
      if (min !== start) r.swap("swap", start, min, `Swapped the minimum, ${r.value(min)}, to position ${start}.`);
      r.settle("pass", start, `${r.value(start)} is in its final place.`);
    }
  },
);

const insertion = define(
  {
    id: "insertion-sort",
    name: "Insertion sort",
    summary: "Grows a sorted section from the left, sliding each new value back to where it fits.",
    time: "O(n²), or O(n) if already sorted",
    space: "O(1)",
  },
  `
function insertionSort(a) {
  for (let i = 1; i < a.length; i++) {
    let j = i; //@pick
    while (j > 0 && a[j - 1] > a[j]) { //@compare
      [a[j - 1], a[j]] = [a[j], a[j - 1]]; //@swap
      j--;
    }
  }
  return a; //@done
}`,
  (r) => {
    for (let i = 1; i < r.length; i++) {
      r.range = [0, i];
      r.info("pick", `Take ${r.value(i)} and slide it into the sorted section.`, [i]);
      for (let j = i; j > 0; j--) {
        const [x, y] = [r.value(j - 1), r.value(j)];
        r.compare("compare", j - 1, j, x > y ? `${x} is greater than ${y}, so ${y} moves left.` : `${x} is not greater than ${y}. ${y} stays here.`);
        if (x <= y) break;
        r.swap("swap", j - 1, j, `Moved ${y} left past ${x}.`);
      }
    }
  },
);

const merge = define(
  {
    id: "merge-sort",
    name: "Merge sort",
    summary: "Splits the array in half, sorts each half, then merges the two sorted halves.",
    time: "O(n log n)",
    space: "O(n)",
  },
  `
function mergeSort(a, lo = 0, hi = a.length) {
  if (hi - lo < 2) return a;
  const mid = (lo + hi) >> 1;
  mergeSort(a, lo, mid);
  mergeSort(a, mid, hi);

  const merged = []; //@begin
  let l = lo, r = mid;
  while (l < mid && r < hi) {
    const takeLeft = a[l] <= a[r]; //@compare
    merged.push(takeLeft ? a[l++] : a[r++]); //@take
  }
  merged.push(...a.slice(l, mid), ...a.slice(r, hi)); //@rest
  merged.forEach((value, k) => (a[lo + k] = value));
  return a; //@done
}`,
  (r) => {
    // The picture always shows: merged so far, then what is left of each half.
    // That keeps every value on screen while the real code fills a second array.
    const sort = (lo: number, hi: number) => {
      if (hi - lo < 2) return;
      const mid = (lo + hi) >> 1;
      sort(lo, mid);
      sort(mid, hi);

      const left = r.order.slice(lo, mid);
      const right = r.order.slice(mid, hi);
      const merged: number[] = [];
      r.range = [lo, hi - 1];
      r.info("begin", `Merge the sorted halves at positions ${lo} to ${mid - 1} and ${mid} to ${hi - 1}.`);
      while (left.length > 0 && right.length > 0) {
        const l = lo + merged.length;
        const rightStart = l + left.length;
        const [x, y] = [r.value(l), r.value(rightStart)];
        const takeLeft = x <= y;
        r.compare("compare", l, rightStart, `Compare the front of each half: ${x} and ${y}.`);
        merged.push(takeLeft ? left.shift()! : right.shift()!);
        r.arrange("take", lo, [...merged, ...left, ...right], 1, [l], `Took ${takeLeft ? x : y} from the ${takeLeft ? "left" : "right"} half.`);
      }
      const rest = left.length + right.length;
      r.arrange("rest", lo, [...merged, ...left, ...right], rest, Array.from({ length: rest }, (_, k) => hi - rest + k), `One half is empty, so the remaining ${rest === 1 ? "value goes" : `${rest} values go`} at the end.`);
    };
    sort(0, r.length);
  },
);

const quick = define(
  {
    id: "quick-sort",
    name: "Quick sort",
    summary: "Picks a pivot, moves smaller values to its left, then sorts each side.",
    time: "O(n log n) on average, O(n²) at worst",
    space: "O(log n) on average",
  },
  `
function quickSort(a, lo = 0, hi = a.length - 1) {
  if (lo >= hi) return a;
  const pivot = a[hi]; //@pivot
  let wall = lo;
  for (let i = lo; i < hi; i++) {
    if (a[i] < pivot) { //@compare
      [a[i], a[wall]] = [a[wall], a[i]]; //@swap
      wall++;
    }
  }
  [a[wall], a[hi]] = [a[hi], a[wall]]; //@place
  quickSort(a, lo, wall - 1);
  quickSort(a, wall + 1, hi);
  return a; //@done
}`,
  (r) => {
    const sort = (lo: number, hi: number) => {
      if (lo === hi) r.settled.add(lo);
      if (lo >= hi) return;
      const pivot = r.value(hi);
      let wall = lo;
      r.range = [lo, hi];
      r.info("pivot", `Use the last value, ${pivot}, as the pivot.`, [hi]);
      for (let i = lo; i < hi; i++) {
        const x = r.value(i);
        r.compare("compare", i, hi, x < pivot ? `${x} is less than the pivot, ${pivot}, so it belongs on the left.` : `${x} is not less than the pivot, ${pivot}. Leave it.`);
        if (x < pivot) {
          // Swapping a value with itself changes nothing, so it isn't a step.
          if (i !== wall) r.swap("swap", wall, i, `Swapped ${x} into the left side.`);
          wall++;
        }
      }
      if (wall !== hi) r.swap("place", wall, hi, `Moved the pivot, ${pivot}, between the two sides.`);
      r.settle("place", wall, `The pivot, ${pivot}, is in its final place.`);
      sort(lo, wall - 1);
      sort(wall + 1, hi);
    };
    sort(0, r.length - 1);
  },
);

export const sortingAlgorithms = [bubble, selection, insertion, merge, quick];
