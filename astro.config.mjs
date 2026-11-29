import { defineConfig } from "astro/config";

const isCI = process.env.GITHUB_ACTIONS === "true";
const site = process.env.SITE_URL || (isCI ? "https://andres-chirinos.github.io" : undefined);
const base = process.env.BASE_PATH || (isCI ? "/archivo-asamblea" : "/");

export default defineConfig({
  output: "static",
  ...(site ? { site } : {}),
  base,
});
