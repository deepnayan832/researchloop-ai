import test from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { ResearchStore } from "../server/db/index.js";
import { createResearchServer } from "../server/http.js";
import { ResearchOrchestrator } from "../server/loop/orchestrator.js";
import type { AppConfig } from "../server/types.js";

const appConfig: AppConfig = {
  port: 0, host: "127.0.0.1", databasePath: ":memory:", llmBaseUrl: "https://api.example/v1",
  llmApiKey: "", llmModel: "", tavilyApiKey: "", marketDataProvider: "yahoo",
  marketDataBaseUrl: "", marketDataApiKey: ""
};

async function listen(server: Server): Promise<string> {
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => resolve());
  });
  const address = server.address() as AddressInfo;
  return "http://127.0.0.1:" + address.port;
}

test("serves /assets/neural-graph-3d.js with JavaScript MIME type", async (t) => {
  const store = new ResearchStore(":memory:");
  const orchestrator = new ResearchOrchestrator(store, appConfig);
  const server = createResearchServer({ config: appConfig, store, orchestrator });
  const base = await listen(server);
  t.after(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    store.close();
  });

  const res = await fetch(`${base}/assets/neural-graph-3d.js`);
  assert.equal(res.status, 200);
  assert.match(res.headers.get("content-type") || "", /text\/javascript/);
});
