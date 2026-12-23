import path from "node:path";
import type { NextConfig } from "next";

// Read when the app is built, so set API_URL before `next build` in production.
const apiUrl = process.env.API_URL ?? "http://localhost:4000";

const config: NextConfig = {
  turbopack: { root: path.join(import.meta.dirname, "..") },
  // The browser only talks to this origin, so the API needs no CORS setup.
  rewrites: async () => [{ source: "/api/:path*", destination: `${apiUrl}/api/:path*` }],
};

export default config;
