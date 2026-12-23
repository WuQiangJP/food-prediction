// Food-101 class names in the official alphabetical order used by the training pipeline.
// Verified 2026-12-23: the exported model returns 101 logits in this order.
export const FOOD101_LABELS = Object.freeze([
  "apple_pie", "baby_back_ribs", "baklava", "beef_carpaccio",
  "beef_tartare", "beet_salad", "beignets", "bibimbap",
  "bread_pudding", "breakfast_burrito", "bruschetta", "caesar_salad",
  "cannoli", "caprese_salad", "carrot_cake", "ceviche",
  "cheesecake", "cheese_plate", "chicken_curry", "chicken_quesadilla",
  "chicken_wings", "chocolate_cake", "chocolate_mousse", "churros",
  "clam_chowder", "club_sandwich", "crab_cakes", "creme_brulee",
  "croque_madame", "cup_cakes", "deviled_eggs", "donuts",
  "dumplings", "edamame", "eggs_benedict", "escargots",
  "falafel", "filet_mignon", "fish_and_chips", "foie_gras",
  "french_fries", "french_onion_soup", "french_toast", "fried_calamari",
  "fried_rice", "frozen_yogurt", "garlic_bread", "gnocchi",
  "greek_salad", "grilled_cheese_sandwich", "grilled_salmon", "guacamole",
  "gyoza", "hamburger", "hot_and_sour_soup", "hot_dog",
  "huevos_rancheros", "hummus", "ice_cream", "lasagna",
  "lobster_bisque", "lobster_roll_sandwich", "macaroni_and_cheese", "macarons",
  "miso_soup", "mussels", "nachos", "omelette",
  "onion_rings", "oysters", "pad_thai", "paella",
  "pancakes", "panna_cotta", "peking_duck", "pho",
  "pizza", "pork_chop", "poutine", "prime_rib",
  "pulled_pork_sandwich", "ramen", "ravioli", "red_velvet_cake",
  "risotto", "samosa", "sashimi", "scallops",
  "seaweed_salad", "shrimp_and_grits", "spaghetti_bolognese", "spaghetti_carbonara",
  "spring_rolls", "steak", "strawberry_shortcake", "sushi",
  "tacos", "takoyaki", "tiramisu", "tuna_tartare",
  "waffles",
]);

import { FOOD101_NUTRITION } from "../data/food101-nutrition.js";

function buildMap() {
  const map = new Map();
  for (const entry of FOOD101_NUTRITION) {
    const kind = entry.source.kind;
    const approximation = kind === "mext" ? "exact" : kind === "composite" ? "approximate" : "unavailable";
    map.set(entry.label, { foodId: entry.label, approximation });
  }
  return map;
}

export const FOOD101_TO_FOOD = buildMap();

// Food-101 has no "not food" class, so a weak top-1 means the photo probably shows
// something outside the 101 dishes. The page still lists the candidates but marks them.
// 0.4 sits between the lowest in-scope top-1 (0.46) and the highest out-of-scope one (0.37)
// on the 16-image calibration set recorded in ROADMAP.md; the set is small, so revisit it.
export const LOW_CONFIDENCE_THRESHOLD = 0.4;

export function mapPredictions(probabilities, { topK = 5 } = {}) {
  if (!probabilities || probabilities.length !== FOOD101_LABELS.length) {
    throw new TypeError("PROBABILITY_LENGTH_INVALID");
  }
  const ranked = Array.from(probabilities, (value, index) => ({ value, index })).sort((a, b) => b.value - a.value);
  const candidates = [];
  for (const entry of ranked.slice(0, topK)) {
    const label = FOOD101_LABELS[entry.index];
    const mapped = FOOD101_TO_FOOD.get(label);
    if (!mapped) continue;
    candidates.push({
      foodId: mapped.foodId,
      modelLabel: label,
      approximation: mapped.approximation,
      confidence: entry.value,
    });
  }
  const topConfidence = candidates.length > 0 ? candidates[0].confidence : 0;
  return { candidates, uncovered: null, topConfidence, lowConfidence: topConfidence < LOW_CONFIDENCE_THRESHOLD };
}
