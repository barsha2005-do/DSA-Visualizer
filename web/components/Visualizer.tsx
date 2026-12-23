"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getAlgorithms, getTrace } from "@/lib/api";
import { parseEdges, parseValues } from "@/lib/parse";
import type { AlgorithmInfo, Category } from "@/lib/types";
import { Lane, type Run } from "./Lane";
import { TweenTime } from "./motion";
import { Transport } from "./Transport";

const GROUPS: { category: Category; title: string }[] = [
  { category: "sorting", title: "Sorting" },
  { category: "graph", title: "Graphs" },
  { category: "tree", title: "Binary search trees" },
];

const DEFAULTS = {
  sorting: "38, 12, 71, 5, 54, 90, 27, 63, 19, 46, 82, 33",
  graph: "A-B:4, A-C:2, B-C:1, B-D:5, C-D:8, C-E:10, D-E:2, D-F:6, E-F:3, F-G:1",
  tree: "50, 30, 70, 20, 40, 60, 80, 35, 45, 65",
  start: "A",
  target: "45",
};
type Inputs = typeof DEFAULTS;

function readInput(info: AlgorithmInfo, inputs: Inputs) {
  if (info.category === "graph") {
    const edges = parseEdges(inputs.graph);
    return { values: [], edges, body: { edges, start: inputs.start.trim() } };
  }
  const values = parseValues(inputs[info.category]);
  if (!info.needsTarget) return { values, edges: [], body: { values } };
  const target = parseValues(inputs.target);
  if (target.length !== 1) throw new Error("Enter one value to find.");
  return { values, edges: [], body: { values, target: target[0] } };
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return reduced;
}

export function Visualizer() {
  const [algorithms, setAlgorithms] = useState<AlgorithmInfo[]>([]);
  const [picked, setPicked] = useState("quick-sort");
  const [rival, setRival] = useState("");
  const [inputs, setInputs] = useState<Inputs>(DEFAULTS);
  const [runs, setRuns] = useState<Run[]>([]);
  const [error, setError] = useState("");
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(4);
  const request = useRef(0);
  const reducedMotion = usePrefersReducedMotion();

  const info = algorithms.find((a) => a.id === picked);
  const last = Math.max(0, ...runs.map((r) => r.trace.steps.length - 1));

  const run = useCallback(async (all: AlgorithmInfo[], ids: string[], from: Inputs) => {
    const id = ++request.current;
    setPlaying(false);
    try {
      const chosen = ids.filter(Boolean).map((x) => all.find((a) => a.id === x)!);
      const { values, edges, body } = readInput(chosen[0], from);
      const traces = await Promise.all(chosen.map((a) => getTrace(a.id, body)));
      if (id !== request.current) return; // A newer request has replaced this one.
      setRuns(traces.map((trace) => ({ id, trace, values, edges })));
      setIndex(0);
      setError("");
    } catch (e) {
      if (id === request.current) setError((e as Error).message);
    }
  }, []);

  const load = useCallback(async () => {
    try {
      const all = await getAlgorithms();
      setAlgorithms(all);
      await run(all, ["quick-sort"], DEFAULTS);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [run]);

  useEffect(() => void load(), [load]);

  const pick = (id: string) => {
    setPicked(id);
    setRival("");
    void run(algorithms, [id], inputs);
  };
  const compare = (id: string) => {
    setRival(id);
    void run(algorithms, [picked, id], inputs);
  };
  const edit = (key: keyof Inputs) => (e: { target: { value: string } }) => setInputs({ ...inputs, [key]: e.target.value });
  const shuffle = () => {
    const values = Array.from({ length: 14 }, () => 5 + Math.floor(Math.random() * 95));
    const next = { ...inputs, [info!.category]: [...new Set(values)].join(", ") };
    setInputs(next);
    void run(algorithms, [picked, rival], next);
  };

  const seek = useCallback(
    (to: number) => {
      setPlaying(false);
      setIndex(Math.min(last, Math.max(0, to)));
    },
    [last],
  );
  const toggle = useCallback(() => {
    if (!playing && index === last) setIndex(0);
    setPlaying(!playing);
  }, [playing, index, last]);

  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      setIndex(index + 1);
      if (index + 1 >= last) setPlaying(false);
    }, 1000 / speed);
    return () => clearTimeout(timer);
  }, [playing, index, last, speed]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, select, button, pre")) return;
      if (e.key === "ArrowRight") seek(index + 1);
      else if (e.key === "ArrowLeft") seek(index - 1);
      else if (e.key === " ") toggle();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [seek, toggle, index]);

  const tweenTime = useMemo(() => (reducedMotion ? 0 : Math.min(0.35, 0.8 / speed)), [reducedMotion, speed]);
  const rivals = info && info.category !== "tree" ? algorithms.filter((a) => a.category === info.category && a.id !== picked) : [];

  return (
    <main>
      <header className="masthead">
        <h1>Dry Run</h1>
        <p>Step through an algorithm on your own input.</p>
      </header>

      {algorithms.length === 0 ? (
        error ? (
          <div className="offline" role="alert">
            <p>{error}</p>
            <button type="button" className="primary" onClick={load}>Try again</button>
          </div>
        ) : (
          <p className="loading">Loading algorithms…</p>
        )
      ) : (
        <>
          <nav aria-label="Algorithms">
            {GROUPS.map(({ category, title }) => (
              <div key={category} role="group" aria-label={title}>
                <span>{title}</span>
                {algorithms
                  .filter((a) => a.category === category)
                  .map((a) => (
                    <button key={a.id} type="button" aria-pressed={a.id === picked} onClick={() => pick(a.id)}>{a.name}</button>
                  ))}
              </div>
            ))}
          </nav>

          <label className="picker">
            Algorithm
            <select value={picked} onChange={(e) => pick(e.target.value)}>
              {GROUPS.map(({ category, title }) => (
                <optgroup key={category} label={title}>
                  {algorithms.filter((a) => a.category === category).map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </optgroup>
              ))}
            </select>
          </label>

          <form
            className="setup"
            onSubmit={(e) => {
              e.preventDefault();
              void run(algorithms, [picked, rival], inputs);
            }}
          >
            <label className="wide">
              {info!.category === "graph" ? "Edges, written as from-to:weight" : info!.category === "tree" ? "Values, in the order they are inserted" : "Values to sort"}
              <input value={inputs[info!.category]} onChange={edit(info!.category)} spellCheck={false} aria-describedby={error ? "input-error" : undefined} aria-invalid={error !== ""} />
            </label>
            {info!.category === "graph" && (
              <label className="narrow">Start node<input value={inputs.start} onChange={edit("start")} spellCheck={false} /></label>
            )}
            {info!.needsTarget && (
              <label className="narrow">Find<input value={inputs.target} onChange={edit("target")} inputMode="numeric" /></label>
            )}
            {rivals.length > 0 && (
              <label>
                Compare with
                <select value={rival} onChange={(e) => compare(e.target.value)}>
                  <option value="">Nothing</option>
                  {rivals.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              </label>
            )}
            <button type="submit" className="primary">Use this input</button>
            {info!.category !== "graph" && <button type="button" onClick={shuffle}>Random values</button>}
            {error && <p id="input-error" role="alert">{error}</p>}
          </form>

          {runs.length > 0 && (
            <TweenTime value={tweenTime}>
              <div className={runs.length > 1 ? "lanes lanes-two" : "lanes"}>
                {runs.map((r) => <Lane key={r.trace.algorithm.id} run={r} index={index} />)}
              </div>
              <Transport runs={runs} index={index} last={last} playing={playing} speed={speed} onSeek={seek} onToggle={toggle} onSpeed={setSpeed} />
            </TweenTime>
          )}
        </>
      )}
    </main>
  );
}
