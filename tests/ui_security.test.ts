import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { ResearchStore } from "../server/db/index.js";
import { createResearchServer } from "../server/http.js";
import { ResearchOrchestrator } from "../server/loop/orchestrator.js";
import type { AppConfig } from "../server/types.js";

const appConfig: AppConfig = {
  port: 0,
  host: "127.0.0.1",
  databasePath: ":memory:",
  llmBaseUrl: "https://api.example/v1",
  llmApiKey: "",
  llmModel: "",
  tavilyApiKey: "",
  marketDataProvider: "yahoo",
  marketDataBaseUrl: "",
  marketDataApiKey: "",
};

async function listen(server: Server): Promise<string> {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address() as AddressInfo;
  return `http://127.0.0.1:${address.port}`;
}

test("serves modernized frontend assets, SEO files, and strict CSP without inline/external fonts", async (t) => {
  const store = new ResearchStore(":memory:");
  const orchestrator = new ResearchOrchestrator(store, appConfig);
  const server = createResearchServer({ config: appConfig, store, orchestrator });
  const base = await listen(server);
  t.after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    store.close();
  });

  const htmlRes = await fetch(`${base}/`);
  assert.equal(htmlRes.status, 200);
  assert.equal(htmlRes.headers.get("x-robots-tag"), "noindex, nofollow");
  const csp = htmlRes.headers.get("content-security-policy") || "";
  assert.match(csp, /script-src 'self'/);
  assert.match(csp, /style-src 'self'/);
  assert.doesNotMatch(csp, /fonts\.googleapis\.com/);
  assert.doesNotMatch(csp, /fonts\.gstatic\.com/);

  const html = await htmlRes.text();
  assert.match(html, /id="theme-toggle"/);
  assert.match(html, /assets\/neural-graph-3d\.js/);
  assert.match(html, /href="assets\/research-loop-ai-logo\.svg"/);
  assert.doesNotMatch(html, /liquid-glass-demo/);

  for (const assetPath of [
    "/assets/neural-graph-3d.js",
    "/assets/research-loop-ai-logo.svg",
    "/styles-3d.css",
    "/styles.css",
    "/robots.txt",
    "/sitemap.xml",
  ]) {
    const assetRes = await fetch(`${base}${assetPath}`);
    if (assetPath.endsWith(".txt")) assert.match(assetRes.headers.get("content-type") || "", /^text\/plain/);
    if (assetPath.endsWith(".xml")) assert.match(assetRes.headers.get("content-type") || "", /^application\/xml/);
    assert.equal(assetRes.status, 200, `Expected ${assetPath} to return 200`);
  }

  const session = await fetch(base + "/api/session");
  const setCookie = session.headers.get("set-cookie");
  assert.ok(setCookie, "Expected session set-cookie header");
  const cookie = setCookie.split(";")[0] || "";
  assert.ok(cookie, "Expected non-empty session cookie");
  for (const [type, status] of [["application/json-other", 415], ["application/json; charset=utf-8", 201]] as const) {
    const result = await fetch(base + "/api/watchlist", {
      method: "POST",
      headers: { Cookie: cookie, Origin: base, "Content-Type": type },
      body: JSON.stringify({ symbol: "INFY", exchange: "NSE" })
    });
    assert.equal(result.status, status);
  }

  const demoRes = await fetch(`${base}/liquid-glass-demo.html`);
  assert.equal(demoRes.status, 404);
});

test("uses scrypt password hashing for Basic Auth and removes legacy demo artifacts", () => {
  const repoRoot = path.resolve(__dirname, "..");
  const httpSource = fs.readFileSync(path.join(repoRoot, "server", "http.ts"), "utf8");
  assert.match(httpSource, /scryptSync/);

  const stylesSource = fs.readFileSync(path.join(repoRoot, "styles.css"), "utf8");
  assert.doesNotMatch(stylesSource, /fonts\.googleapis\.com/);

  const styles3dSource = fs.readFileSync(path.join(repoRoot, "styles-3d.css"), "utf8");
  assert.match(styles3dSource, /\[data-theme="light"\]/);
  assert.match(styles3dSource, /\.overview-hero-grid/);

  for (const removedFile of ["liquid-glass-demo.html", "liquid-glass-demo.css", "liquid-glass-demo.js"]) {
    assert.equal(fs.existsSync(path.join(repoRoot, removedFile)), false, `${removedFile} should be removed`);
  }

  const indexHtml = fs.readFileSync(path.join(repoRoot, "index.html"), "utf8");
  assert.match(indexHtml, /class="avatar avatar-small" aria-hidden="true">RL/);
  assert.match(indexHtml, /<span class="sr-only"> settings<\/span>/);
  assert.match(styles3dSource, /\.sidebar \.sidebar-label\s*\{\s*color:\s*#a7b8cc/);
  const graphJs = fs.readFileSync(path.join(repoRoot, "assets", "neural-graph-3d.js"), "utf8");
  assert.match(graphJs, /webgl-fallback/);
  assert.match(graphJs, /aria-pressed/);
  assert.match(graphJs, /e === 5 \? \[4, 4\] : \[\]/);
  assert.match(graphJs, /workflow-announcement/);
  const appJs = fs.readFileSync(path.join(repoRoot, "app.js"), "utf8");
  assert.match(appJs, /meta\[name="theme-color"\]/);
});
