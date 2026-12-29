import fs from "node:fs";
import path from "node:path";
import type { NextConfig } from "next";

function loadRootPublicEnv(): Record<string, string> {
  const rootEnvPath = path.resolve(process.cwd(), "..", ".env");
  const envVars: Record<string, string> = {};
  if (!fs.existsSync(rootEnvPath)) return envVars;

  const lines = fs.readFileSync(rootEnvPath, "utf-8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (key.startsWith("NEXT_PUBLIC_")) {
      envVars[key] = val;
    }
  }
  return envVars;
}

const nextConfig: NextConfig = {
  env: loadRootPublicEnv(),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
