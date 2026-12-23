import test from "node:test";
import assert from "node:assert/strict";
import { ModelUnavailableError, recognizeFood } from "../src/model-adapter.js";
import { DATA_STATUS, FOODS } from "../data/foods.js";

const FOOD_IDS = new Set(FOODS.map((food) => food.id));

test("recognition without a photo fails explicitly instead of fabricating a result", async () => {
  await assert.rejects(recognizeFood(), (error) => {
    assert.ok(error instanceof TypeError);
    assert.equal(error.message, "PHOTO_REQUIRED");
    return true;
  });
});

test("the adapter exposes a distinct error for a model that cannot load", () => {
  const error = new ModelUnavailableError(new Error("offline"));
  assert.equal(error.code, "MODEL_UNAVAILABLE");
  assert.equal(error.name, "ModelUnavailableError");
});

test("every mapped food id exists in the demo food list", async () => {
  const { FOOD101_TO_FOOD } = await import("../src/food101.js");
  assert.ok(FOOD101_TO_FOOD.size > 0);
  for (const [label, mapped] of FOOD101_TO_FOOD) {
    assert.ok(FOOD_IDS.has(mapped.foodId), `${label} -> ${mapped.foodId}`);
    assert.ok(["exact", "approximate", "unavailable"].includes(mapped.approximation), label);
  }
});

test("nutrition data records its source and does not claim verification", () => {
  assert.equal(DATA_STATUS.kind, "sourced");
  assert.equal(DATA_STATUS.verified, false);
  assert.match(DATA_STATUS.attribution, /文部科学省/);
  assert.equal(FOODS.length, 101);
  for (const food of FOODS) {
    assert.ok(food.name.ja && food.name.en, food.id);
    if (food.kcalPer100g !== null) assert.equal(food.kcalPer100g.length, 2, food.id);
  }
});

test("every message key used by the page exists in both languages", async () => {
  const { readFile } = await import("node:fs/promises");
  const source = await readFile(new URL("../src/app.js", import.meta.url), "utf8");
  const keys = new Set();
  for (const match of source.matchAll(/setMessage\([^,]+,\s*"([A-Za-z]+)"/g)) keys.add(match[1]);
  // createElement("button") also ends with "t(", so require a non-identifier character before t(
  for (const match of source.matchAll(/(?<![A-Za-z0-9_$])t\("([A-Za-z]+)"\)/g)) keys.add(match[1]);
  assert.ok(keys.size > 10);
  for (const key of keys) {
    const ja = source.match(new RegExp(`^\\s{4}${key}:`, "m"));
    assert.ok(ja, `missing key ${key}`);
    const occurrences = source.match(new RegExp(`^\\s{4}${key}:`, "gm"));
    assert.equal(occurrences.length, 2, `${key} must exist in ja and en`);
  }
});

test("prefetch is skipped when the visitor asks to save data or is on a very slow link", async () => {
  const { shouldPrefetchModel, scheduleModelPrefetch } = await import("../src/model-adapter.js");
  assert.equal(shouldPrefetchModel(undefined), true);
  assert.equal(shouldPrefetchModel({ effectiveType: "4g" }), true);
  assert.equal(shouldPrefetchModel({ saveData: true }), false);
  assert.equal(shouldPrefetchModel({ effectiveType: "2g" }), false);
  assert.equal(shouldPrefetchModel({ effectiveType: "slow-2g", saveData: false }), false);
  // Skipping must not schedule anything, so nothing is downloaded behind the visitor's back.
  assert.equal(scheduleModelPrefetch({ connection: { saveData: true } }), false);
});
