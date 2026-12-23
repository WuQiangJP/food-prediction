import test from "node:test";
import assert from "node:assert/strict";
import { FOOD101_LABELS, FOOD101_TO_FOOD, LOW_CONFIDENCE_THRESHOLD, mapPredictions } from "../src/food101.js";
import { FOOD101_NUTRITION } from "../data/food101-nutrition.js";

function probabilities(entries) {
  const values = new Array(FOOD101_LABELS.length).fill(0);
  for (const [label, value] of entries) {
    const index = FOOD101_LABELS.indexOf(label);
    assert.notEqual(index, -1, `unknown label ${label}`);
    values[index] = value;
  }
  return values;
}

test("the label table holds the 101 Food-101 classes in a stable order", () => {
  assert.equal(FOOD101_LABELS.length, 101);
  assert.equal(FOOD101_LABELS[0], "apple_pie");
  assert.equal(FOOD101_LABELS[95], "sushi");
  assert.equal(FOOD101_LABELS[100], "waffles");
  assert.equal(new Set(FOOD101_LABELS).size, 101);
});

test("every class maps to its own food entry, so recognition keeps its label", () => {
  assert.equal(FOOD101_TO_FOOD.size, 101);
  for (const entry of FOOD101_NUTRITION) {
    assert.equal(FOOD101_TO_FOOD.get(entry.label).foodId, entry.label);
  }
});

test("the approximation flag follows how the value was sourced", () => {
  assert.equal(FOOD101_TO_FOOD.get("apple_pie").approximation, "exact");
  assert.equal(FOOD101_TO_FOOD.get("miso_soup").approximation, "approximate");
  const noData = FOOD101_NUTRITION.find((entry) => entry.source.kind === "none").label;
  assert.equal(FOOD101_TO_FOOD.get(noData).approximation, "unavailable");
});

test("candidates keep order, label and confidence for the top-k classes", () => {
  const result = mapPredictions(probabilities([["ramen", 0.5], ["miso_soup", 0.2], ["sushi", 0.1]]));
  assert.equal(result.uncovered, null);
  assert.deepEqual(result.candidates.slice(0, 3).map((c) => c.foodId), ["ramen", "miso_soup", "sushi"]);
  assert.equal(result.candidates[0].confidence, 0.5);
  assert.equal(result.candidates[0].approximation, "approximate");
  assert.equal(result.candidates.length, 5);
});

test("a class without reference values is still returned, marked unavailable", () => {
  const noData = FOOD101_NUTRITION.find((entry) => entry.source.kind === "none").label;
  const result = mapPredictions(probabilities([[noData, 0.7]]));
  assert.equal(result.candidates[0].foodId, noData);
  assert.equal(result.candidates[0].approximation, "unavailable");
});

test("malformed probability vectors are rejected", () => {
  assert.throws(() => mapPredictions(new Array(10).fill(0.1)), (error) => error.message === "PROBABILITY_LENGTH_INVALID");
});

test("a weak top-1 is flagged as low confidence instead of being presented as an answer", () => {
  assert.equal(LOW_CONFIDENCE_THRESHOLD, 0.4);
  const weak = mapPredictions(probabilities([["ramen", 0.19], ["chicken_curry", 0.13]]));
  assert.equal(weak.lowConfidence, true);
  assert.equal(weak.topConfidence, 0.19);
  assert.ok(weak.candidates.length > 0, "candidates stay visible for the user to judge");
});

test("a confident top-1 is not flagged", () => {
  const strong = mapPredictions(probabilities([["ramen", 0.71]]));
  assert.equal(strong.lowConfidence, false);
  assert.equal(strong.topConfidence, 0.71);
});

test("the threshold boundary sits at 40 percent", () => {
  assert.equal(mapPredictions(probabilities([["ramen", 0.4]])).lowConfidence, false);
  assert.equal(mapPredictions(probabilities([["ramen", 0.39]])).lowConfidence, true);
  // observed case: a tempura photo returns onion_rings at 0.37
  assert.equal(mapPredictions(probabilities([["onion_rings", 0.37]])).lowConfidence, true);
});
