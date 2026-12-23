export const MAX_PORTION_GRAMS = 2000;

export function calculateCalorieRange(food, portionGrams) {
  if (food && food.kcalPer100g === null) {
    throw new TypeError("NO_DATA");
  }
  if (!food || !Array.isArray(food.kcalPer100g) || food.kcalPer100g.length !== 2) {
    throw new TypeError("FOOD_RANGE_INVALID");
  }

  const [minimumPer100g, maximumPer100g] = food.kcalPer100g;
  const values = [portionGrams, minimumPer100g, maximumPer100g];
  if (values.some((value) => typeof value !== "number" || !Number.isFinite(value))) {
    throw new TypeError("NUMERIC_INPUT_INVALID");
  }
  if (portionGrams <= 0 || portionGrams > MAX_PORTION_GRAMS) {
    throw new RangeError("PORTION_OUT_OF_RANGE");
  }
  if (minimumPer100g < 0 || maximumPer100g < minimumPer100g) {
    throw new RangeError("FOOD_RANGE_INVALID");
  }

  const roundToTen = (value) => Math.round(value / 10) * 10;
  return {
    foodId: food.id,
    portionGrams,
    minimumKcal: roundToTen((portionGrams * minimumPer100g) / 100),
    maximumKcal: roundToTen((portionGrams * maximumPer100g) / 100),
    dataStatus: "sourced",
  };
}
