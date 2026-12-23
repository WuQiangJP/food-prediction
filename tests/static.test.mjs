import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../", import.meta.url);
const read = (path) => readFile(new URL(path, root), "utf8");

test("page has Japanese and English controls and no remote runtime dependency", async () => {
  const html = await read("index.html");
  assert.match(html, /data-language="ja"/);
  assert.match(html, /data-language="en"/);
  // External *resource* loads stay forbidden; a documentation hyperlink is allowed but must be safe.
  assert.doesNotMatch(html, /<(?:script|link|img|iframe|source)[^>]+(?:src|href)="https?:\/\//i);
  for (const link of html.match(/<a [^>]*href="https?:\/\/[^"]+"[^>]*>/gi) ?? []) {
    assert.match(link, /rel="noopener noreferrer"/i, `external link needs rel=noopener: ${link}`);
    assert.match(link, /target="_blank"/i, `external link should open in a new tab: ${link}`);
  }
});

test("application source contains no credential or D1 integration", async () => {
  const source = await Promise.all(["src/app.js", "src/model-adapter.js", "data/foods.js"].map(read));
  const combined = source.join("\n");
  assert.doesNotMatch(combined, /Wu_Cloudflare|Cloudflare_API_tokens|Wu_Github_tokens/);
  assert.doesNotMatch(combined, /env\.(?:DB|D1)|D1Database|\.prepare\(|\.exec\(/);
});

test("the model and the inference runtime are served from the project itself", async () => {
  const adapter = await read("src/model-adapter.js");
  assert.match(adapter, /\.\.\/models\/mobilenet_v2_food101\.onnx/);
  assert.match(adapter, /\.\.\/vendor\/onnxruntime\/ort\.wasm\.min\.mjs/);
  assert.doesNotMatch(adapter, /https?:\/\//);
  const { stat } = await import("node:fs/promises");
  const model = await stat(new URL("models/mobilenet_v2_food101.onnx", root));
  assert.ok(model.size > 1_000_000);
  assert.ok(model.size <= 25 * 1024 * 1024);
  const wasm = await stat(new URL("vendor/onnxruntime/ort-wasm-simd-threaded.wasm", root));
  assert.ok(wasm.size > 1_000_000);
});
