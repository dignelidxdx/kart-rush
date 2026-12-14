import { chromium } from "playwright-core";
import { preview } from "vite";
import { execFileSync, spawn } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";

const binary = process.platform === "win32" ? "bin/api.exe" : "bin/api";
execFileSync("go", ["build", "-o", binary, "./cmd/api"], {
  cwd: "..",
  stdio: "inherit",
});
const api = spawn("./" + binary, [], {
  cwd: "..",
  stdio: ["ignore", "ignore", "pipe"],
});
let server, browser;
try {
  const [message] = await once(api.stderr, "data");
  assert.match(message.toString(), /API listening on/);
  server = await preview({
    preview: { host: "127.0.0.1", port: 4173, strictPort: true },
  });
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
  });
  page.setDefaultTimeout(10000);
  page.on("pageerror", (e) => console.error(e.message));
  const site = "http://127.0.0.1:4173";
  await page.goto(site);
  await page.locator("#start").click();
  await page.keyboard.down("ArrowUp");
  await page.locator("form").waitFor({ timeout: 60000 });
  await page.keyboard.up("ArrowUp");
  await page.locator("input").fill("Pilot");
  await page.locator("form button").click();
  await page.getByText("Verified time", { exact: false }).waitFor();
  console.log(await page.locator("#feedback").innerText());
  const url = site + "/api/v1/orbit-v1/runs";
  const rows = await (await page.request.get(url)).json();
  assert.equal(rows.length, 1);
  const replay = await (await page.request.get(url + "/" + rows[0].id)).json();
  assert.equal(replay.inputs.length, rows[0].ticks);
  replay.inputs.pop();
  assert.equal((await page.request.post(url, { data: replay })).status(), 422);
  await page.reload();
  await page.getByText("Personal best", { exact: false }).waitFor();
  await page.goto(site + "/docs/");
  await page.locator(".opblock").first().waitFor();
  assert.equal(await page.locator(".opblock").count(), 3);
  console.log(
    "Replay, incomplete run rejection, personal best and Swagger UI OK",
  );
} finally {
  await browser?.close();
  await server?.close();
  api.kill();
}
