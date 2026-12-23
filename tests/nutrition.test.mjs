import test from "node:test";
import assert from "node:assert/strict";
import { calculateCalorieRange, MAX_PORTION_GRAMS } from "../src/nutrition.js";

const food = { id: "test-food", kcalPer100g: [100, 200] };

test("calculates a range from independent portion and per-100g values", () => {
  assert.deepEqual(calculateCalorieRange(food, 150), {
    foodId: "test-food",
    portionGrams: 150,
    minimumKcal: 150,
    maximumKcal: 300,
    dataStatus: "sourced",
  });
});

test("rounds to ten kcal without reversing the range", () => {
  const result = calculateCalorieRange({ id: "round", kcalPer100g: [123, 187] }, 77);
  assert.equal(result.minimumKcal, 90);
  assert.equal(result.maximumKcal, 140);
  assert.ok(result.minimumKcal <= result.maximumKcal);
});

test("accepts the documented upper portion boundary", () => {
  assert.equal(calculateCalorieRange(food, MAX_PORTION_GRAMS).maximumKcal, 4000);
});

test("rejects zero, negative, excessive and non-finite portions", () => {
  for (const portion of [0, -1, MAX_PORTION_GRAMS + 1, NaN, Infinity, "150"]) {
    assert.throws(() => calculateCalorieRange(food, portion));
  }
});

test("rejects malformed or reversed food ranges", () => {
  assert.throws(() => calculateCalorieRange(null, 100), /FOOD_RANGE_INVALID/);
  assert.throws(() => calculateCalorieRange({ id: "bad", kcalPer100g: [200, 100] }, 100), /FOOD_RANGE_INVALID/);
  assert.throws(() => calculateCalorieRange({ id: "bad", kcalPer100g: [-1, 100] }, 100), /FOOD_RANGE_INVALID/);
});

test("a dish without reference values is rejected instead of computed", () => {
  assert.throws(
    () => calculateCalorieRange({ id: "baklava", kcalPer100g: null }, 100),
    (error) => error instanceof TypeError && error.message === "NO_DATA",
  );
});
