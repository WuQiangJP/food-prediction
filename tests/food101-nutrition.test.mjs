import test from "node:test";
import assert from "node:assert/strict";
import { FOOD101_NUTRITION, NUTRITION_SOURCE } from "../data/food101-nutrition.js";
import { FOOD101_LABELS } from "../src/food101.js";

test("the dataset covers every Food-101 class in label order", () => {
  assert.equal(FOOD101_NUTRITION.length, 101);
  assert.deepEqual(FOOD101_NUTRITION.map((f) => f.label), FOOD101_LABELS);
  assert.equal(new Set(FOOD101_NUTRITION.map((f) => f.label)).size, 101);
});

test("every entry has both names and a consistent calorie shape", () => {
  for (const food of FOOD101_NUTRITION) {
    assert.ok(food.name.ja && food.name.en, food.label);
    if (food.source.kind === "none") {
      assert.equal(food.kcalPer100g, null, `${food.label} must not invent values`);
      continue;
    }
    assert.ok(Array.isArray(food.kcalPer100g), food.label);
    const [min, max] = food.kcalPer100g;
    assert.ok(Number.isFinite(min) && Number.isFinite(max), food.label);
    assert.ok(min > 0 && min <= max, `${food.label}: ${min}-${max}`);
  }
});

test("direct entries cite a food number from the composition table", () => {
  const direct = FOOD101_NUTRITION.filter((f) => f.source.kind === "mext");
  assert.equal(direct.length, 22);
  for (const food of direct) {
    assert.match(food.source.code, /^\d{4,5}$/, food.label);
    assert.ok(food.source.label.length > 0, food.label);
    assert.equal(food.kcalPer100g[0], food.kcalPer100g[1], `${food.label} uses a single published value`);
  }
});

test("composite entries list ingredients that add up to a plausible total", () => {
  const composite = FOOD101_NUTRITION.filter((f) => f.source.kind === "composite");
  assert.equal(composite.length, 60);
  for (const food of composite) {
    assert.ok(food.source.parts.length >= 1, food.label);
    let grams = 0;
    for (const part of food.source.parts) {
      assert.ok(part.grams > 0, food.label);
      assert.match(part.code, /^\d{4,5}$/, food.label);
      grams += part.grams;
    }
    assert.ok(grams >= 90 && grams <= 110, `${food.label} ingredients total ${grams} g per 100 g`);
  }
});

test("entries with no composition data are counted and stay non-computable", () => {
  const none = FOOD101_NUTRITION.filter((f) => f.source.kind === "none");
  assert.equal(none.length, 19);
  for (const food of none) assert.equal(food.kcalPer100g, null, food.label);
});

test("the MEXT attribution and licence are recorded", () => {
  assert.match(NUTRITION_SOURCE.table, /日本食品標準成分表/);
  assert.match(NUTRITION_SOURCE.attribution, /文部科学省/);
  assert.match(NUTRITION_SOURCE.licence, /CC BY 4.0/);
});
