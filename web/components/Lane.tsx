import { useEffect, useRef } from "react";
import type { Edge, Step, Trace } from "@/lib/types";
import { BarsView } from "./BarsView";
import { GraphView } from "./GraphView";
import { TreeView } from "./TreeView";

export interface Run {
  id: number;
  trace: Trace;
  values: number[];
  edges: Edge[];
}

function Picture({ run, step }: { run: Run; step: Step }) {
  const { view, kind } = step;
  if (view.type === "sorting") return <BarsView view={view} values={run.values} kind={kind} />;
  if (view.type === "graph") return <GraphView view={view} edges={run.edges} kind={kind} />;
  return <TreeView view={view} />;
}

function Contents({ label, items }: { label: string; items: (string | number)[] }) {
  return (
    <p className="contents">
      <span>{label}</span>
      {items.length ? items.map((item) => <code key={item}>{item}</code>) : <em>empty</em>}
    </p>
  );
}

function Code({ lines, active }: { lines: string[]; active: number }) {
  const box = useRef<HTMLPreElement>(null);
  useEffect(() => {
    // Scroll only the code box. scrollIntoView would also move the page.
    const el = box.current;
    const line = el?.children[active - 1] as HTMLElement | undefined;
    if (!el || !line) return;
    const top = line.offsetTop - el.offsetTop;
    if (top < el.scrollTop || top + line.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = top - el.clientHeight / 2;
  }, [active]);
  return (
    <pre className="code" ref={box} tabIndex={0} aria-label="Code">
      {lines.map((line, i) => (
        <code key={i} aria-current={i + 1 === active ? "step" : undefined}>
          {line || " "}
        </code>
      ))}
    </pre>
  );
}

export function Lane({ run, index }: { run: Run; index: number }) {
  const { algorithm, steps } = run.trace;
  const step = steps[Math.min(index, steps.length - 1)];
  const { view } = step;

  return (
    <section className="lane" aria-label={algorithm.name}>
      <div className="stage">
        <header>
          <h2>{algorithm.name}</h2>
          <dl className="counts">
            {Object.entries(step.counts).map(([label, count]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{count}</dd>
              </div>
            ))}
          </dl>
        </header>
        <p className="note">{step.note}</p>
        <Picture key={run.id} run={run} step={step} />
        {view.type === "graph" && <Contents label={algorithm.frontierLabel ?? "Waiting"} items={view.frontier} />}
        {algorithm.id === "bst-inorder" && view.type === "tree" && <Contents label="Output" items={view.output} />}
      </div>
      <div className="listing">
        <Code lines={algorithm.code} active={step.line} />
        <p>{algorithm.summary}</p>
        <dl>
          <div><dt>Time</dt><dd>{algorithm.time}</dd></div>
          <div><dt>Extra space</dt><dd>{algorithm.space}</dd></div>
        </dl>
      </div>
    </section>
  );
}
