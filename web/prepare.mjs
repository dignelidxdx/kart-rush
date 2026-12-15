// This script prepares the public/generated directory for 
// the web client by building the Go WebAssembly binary and copying necessary files.
import { execFileSync } from "node:child_process";
import { mkdirSync, copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";

// Prepare the public/generated directory for the web client.
const out = resolve("public/generated");
mkdirSync(out, { recursive: true });
const root = execFileSync("go", ["env", "GOROOT"], { encoding: "utf8" }).trim();
// Build the Go WebAssembly binary.
// This file compiles the Go code in cmd/wasm into a WebAssembly binary 
// and places it in the public/generated directory.
execFileSync(
  "go",
  ["build", "-trimpath", "-o", join(out, "game.wasm"), "./cmd/wasm"],
  {
    cwd: "..",
    env: { ...process.env, GOOS: "js", GOARCH: "wasm" },
    stdio: "inherit",
  },
);
// Copy the wasm_exec.js file from the Go root to the public/generated directory.
copyFileSync(join(root, "lib/wasm/wasm_exec.js"), join(out, "wasm_exec.js"));
const origin = process.env.VITE_API_ORIGIN || "";
if (origin && (new URL(origin).origin !== origin || !origin.startsWith("https://"))) {
  throw new Error("VITE_API_ORIGIN must be an HTTPS origin without a trailing slash");
}
const spec = readFileSync("../api/openapi.yaml", "utf8");
writeFileSync(join(out, "openapi.yaml"), spec.replace("url: /", "url: " + (origin || "/")));
for (const file of ["swagger-ui.css", "swagger-ui-bundle.js", "LICENSE"]) {
  copyFileSync(join("node_modules/swagger-ui-dist", file), join(out, file));
}
