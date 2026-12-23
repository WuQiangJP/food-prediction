import { FOOD101_NUTRITION, NUTRITION_SOURCE } from "./food101-nutrition.js";

// The demo now uses values derived from the Japanese Standard Tables of Food Composition.
// Entries whose dish has no counterpart keep kcalPer100g = null and stay non-computable.
export const DATA_STATUS = Object.freeze({
  kind: "sourced",
  verified: false,
  table: NUTRITION_SOURCE.table,
  attribution: NUTRITION_SOURCE.attribution,
  counts: Object.freeze({ direct: 22, composite: 60, unavailable: 19 }),
});

export const FOODS = Object.freeze(
  FOOD101_NUTRITION.map((entry) =>
    Object.freeze({
      id: entry.label,
      name: Object.freeze({ ja: entry.name.ja, en: entry.name.en }),
      kcalPer100g: entry.kcalPer100g,
      dataKind: entry.source.kind,
    }),
  ),
);
