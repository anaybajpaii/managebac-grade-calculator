import { build, context } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";

const watch = process.argv.includes("--watch");

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
await cp("manifest.json", "dist/manifest.json");
await cp("popup.html", "dist/popup.html");
await cp("icons", "dist/icons", { recursive: true });
await cp("fonts", "dist/fonts", { recursive: true });

const options = {
  entryPoints: { content: "src/content/index.ts", popup: "src/popup/index.ts", background: "src/background/index.ts" },
  outdir: "dist",
  bundle: true,
  format: "iife", // content scripts can't be ES modules
  target: "chrome110",
  sourcemap: false,
  logLevel: "info",
};

if (watch) {
  const ctx = await context(options);
  await ctx.watch();
  console.log("watching...");
} else {
  await build(options);
}