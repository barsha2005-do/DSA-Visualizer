import express, { type ErrorRequestHandler } from "express";
import { z, ZodError } from "zod";
import { algorithms } from "./trace.js";

const traceRequest = z.object({
  algorithm: z.string("Choose an algorithm."),
  input: z.unknown(),
});

export function createApp() {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "20kb" }));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/api/algorithms", (_req, res) => {
    res.json({ algorithms: [...algorithms.values()].map((a) => a.info) });
  });

  app.post("/api/trace", (req, res) => {
    const { algorithm, input } = traceRequest.parse(req.body);
    const entry = algorithms.get(algorithm);
    if (!entry) {
      res.status(404).json({ error: "There is no algorithm with that id." });
      return;
    }
    res.json(entry.trace(input));
  });

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found." });
  });

  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ZodError) {
      res.status(400).json({ error: error.issues[0].message });
      return;
    }
    // Errors from express.json(), such as malformed or oversized bodies.
    if (error.expose && error.status >= 400 && error.status < 500) {
      res.status(error.status).json({ error: "The request body could not be read." });
      return;
    }
    console.error(error);
    res.status(500).json({ error: "The server hit an unexpected error." });
  };
  app.use(onError);

  return app;
}
