import { memo } from "react";
import type { Step } from "@/lib/types";
import type { Run } from "./Lane";

export const SPEEDS = [1, 2, 4, 8, 16];

/** The whole run at a glance: one colour band per step, drawn to a shared scale. */
const Strip = memo(function Strip({ steps, total }: { steps: Step[]; total: number }) {
  const bands: { kind: string; from: number; size: number }[] = [];
  steps.forEach(({ kind }, i) => {
    const last = bands.at(-1);
    if (last?.kind === kind) last.size++;
    else bands.push({ kind, from: i, size: 1 });
  });
  return (
    <svg className="strip" viewBox={`0 0 ${total} 1`} preserveAspectRatio="none" aria-hidden="true">
      {bands.map((b) => (
        <rect key={b.from} data-kind={b.kind} x={b.from} width={b.size} height={1} />
      ))}
    </svg>
  );
});

interface Props {
  runs: Run[];
  index: number;
  last: number;
  playing: boolean;
  speed: number;
  onSeek(index: number): void;
  onToggle(): void;
  onSpeed(speed: number): void;
}

export function Transport({ runs, index, last, playing, speed, onSeek, onToggle, onSpeed }: Props) {
  return (
    <section className="transport" aria-label="Playback">
      <div className="timeline">
        {runs.map((run) => (
          <div key={run.trace.algorithm.id} className="strip-row">
            {runs.length > 1 && <span>{run.trace.algorithm.name}, {run.trace.steps.length - 1} steps</span>}
            <Strip steps={run.trace.steps} total={last + 1} />
          </div>
        ))}
        <div className="playhead" style={{ left: `${((index + 0.5) / (last + 1)) * 100}%` }} />
        <input type="range" min={0} max={last} value={index} onChange={(e) => onSeek(Number(e.target.value))} aria-label="Step" aria-valuetext={`Step ${index} of ${last}`} />
      </div>
      <div className="controls">
        <button type="button" className="restart" onClick={() => onSeek(0)} disabled={index === 0}>Restart</button>
        <button type="button" onClick={() => onSeek(index - 1)} disabled={index === 0}>Step back</button>
        <button type="button" className="primary" onClick={onToggle}>{playing ? "Pause" : index === last ? "Play again" : "Play"}</button>
        <button type="button" onClick={() => onSeek(index + 1)} disabled={index === last}>Step forward</button>
        <label>
          Speed
          <select value={speed} onChange={(e) => onSpeed(Number(e.target.value))}>
            {SPEEDS.map((s) => (
              <option key={s} value={s}>{s} {s === 1 ? "step" : "steps"} a second</option>
            ))}
          </select>
        </label>
        <output>Step {index} of {last}</output>
        <ul className="legend">
          <li data-kind="compare">Check</li>
          <li data-kind="move">Change</li>
          <li data-kind="visit">Finished or visited</li>
        </ul>
      </div>
    </section>
  );
}
