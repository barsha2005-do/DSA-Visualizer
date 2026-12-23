import type { AlgorithmInfo, Trace } from "./types";

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(path, init).catch(() => null);
  const body = await response?.json().catch(() => null);
  if (response?.ok && body) return body as T;
  throw new Error(body?.error ?? "Can't reach the algorithm server. Check that it is running, then try again.");
}

export const getAlgorithms = () => call<{ algorithms: AlgorithmInfo[] }>("/api/algorithms").then((r) => r.algorithms);

export const getTrace = (algorithm: string, input: unknown) =>
  call<Trace>("/api/trace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ algorithm, input }),
  });
