/**
 * Vercel build entry point.
 *
 * With CONVEX_DEPLOY_KEY set (Vercel's Convex integration, or paste the key
 * yourself), this pushes the Convex functions to production and injects the
 * deployment URL as VITE_CONVEX_URL before building the site — no terminal
 * needed anywhere.
 *
 * Without the key it still builds, and the app shows setup instructions
 * instead of a blank screen.
 */
import { execSync } from "node:child_process";

const run = (cmd) => execSync(cmd, { stdio: "inherit", env: process.env });

if (process.env.CONVEX_DEPLOY_KEY) {
  console.log("CONVEX_DEPLOY_KEY found — deploying Convex functions, then building.");
  run(`npx convex deploy --cmd 'npm run build'`);
} else if (process.env.VITE_CONVEX_URL) {
  console.log(`Building against existing deployment ${process.env.VITE_CONVEX_URL}.`);
  run("npm run build");
} else {
  console.warn("No CONVEX_DEPLOY_KEY or VITE_CONVEX_URL — building without a backend.");
  run("npm run build");
}
