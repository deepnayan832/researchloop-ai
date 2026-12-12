import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();

async function read(name: string): Promise<string> {
  return readFile(path.join(root, name), "utf8");
}

/*
 * Regression guard for the theme contract: the workspace is dark-first, so the
 * 3D glass layer must never paint opaque white surfaces over it. That bug made
 * the hero and run table render white-on-white.
 */
test("3D glass surfaces stay on the dark theme tokens", async () => {
  const css = await read("styles-3d.css");
  const surfaceBlocks = css
    .split("}")
    .filter((block) => /\.(panel|query-section|demo-notice|process-section|topbar|app-footer|query-control)\b/.test(block));

  assert.ok(surfaceBlocks.length >= 5, "expected the glass surface rules to be present");
  for (const block of surfaceBlocks) {
    assert.ok(
      !/background[^;]*#[fF]{3,6}\b/.test(block),
      `opaque light background found in glass rule: ${block.slice(0, 80)}`,
    );
    assert.ok(
      !/background[^;]*rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*0\.(8|9)/.test(block),
      `high-opacity white background found in glass rule: ${block.slice(0, 80)}`,
    );
  }
});

test("dark theme tokens are declared once and not gated behind a media query", async () => {
  const css = await read("styles.css");
  assert.match(css, /:root\s*\{[^}]*--canvas:\s*#080d16/, "dark canvas token must be on the root scope");
  assert.match(css, /:root\s*\{[^}]*--ink:\s*#f1f5f9/, "dark ink token must be on the root scope");
});

test("stylesheets load in cascade order with cache-busted filenames", async () => {
  const html = await read("index.html");
  const base = html.indexOf('href="styles.css?');
  const three = html.indexOf('href="styles-3d.css?');
  assert.ok(base > -1 && three > -1, "both stylesheets must be linked");
  assert.ok(base < three, "styles-3d.css must load after styles.css so its overrides win");
  assert.match(html, /styles-3d\.css\?v=20261212/, "styles-3d.css needs a fresh cache-buster");
  assert.match(html, /app\.js\?v=20261212/, "app.js needs a fresh cache-buster");
});

test("the static preview does not probe the API host", async () => {
  const js = await read("app.js");
  assert.match(js, /function isStaticPreview\(\)/, "static preview detection is required");
  assert.match(js, /github\\\.io\$\/i\.test\(location\.hostname\)/, "github.io hosts must be treated as static");
  assert.ok(
    js.indexOf("if (isStaticPreview()) throw") < js.indexOf("await fetch(url"),
    "the static check must run before the network request",
  );
});

test("crawler files are published", async () => {
  const robots = await read("robots.txt");
  const sitemap = await read("sitemap.xml");
  assert.match(robots, /Sitemap: https:\/\/deepnayan832\.github\.io\/researchloop-ai\/sitemap\.xml/);
  assert.match(sitemap, /<loc>https:\/\/deepnayan832\.github\.io\/researchloop-ai\/<\/loc>/);
});
