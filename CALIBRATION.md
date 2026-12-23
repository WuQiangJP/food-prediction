# Low-confidence threshold calibration

How `LOW_CONFIDENCE_THRESHOLD` in `src/food101.js` was chosen.

## Method

16 photos were fetched as Wikipedia thumbnail serves (en.wikipedia REST summary API), then pushed through the
real page in headless Chromium (WASM runtime, no CDN). Each row records the model top-1 and the confidence the
page displayed. Images stayed in `.tmp/audit/calib/` and are not part of the repository.

## Result

| image | expected | top-1 | confidence | flagged |
|---|---|---|---|---|
| ramen | ramen | ramen | 0.62 | no |
| sushi | sushi | sushi | 0.69 | no |
| pizza | pizza | pizza | 0.50 | no |
| hamburger | hamburger | hamburger | 0.92 | no |
| gyoza | gyoza | dumplings | 0.67 | no |
| caesar salad | caesar_salad | caesar_salad | 0.95 | no |
| french fries | french_fries | french_fries | 0.46 | no |
| waffle | waffles | waffles | 0.90 | no |
| tiramisu | tiramisu | tiramisu | 0.94 | no |
| steak | steak | steak | 0.48 | no |
| edamame | edamame | edamame | 0.99 | no |
| tempura (out of scope) | none | onion_rings | 0.37 | yes |
| udon (out of scope) | none | bibimbap | 0.12 | yes |
| Mount Fuji | none | chocolate_cake | 0.10 | yes |
| cat | none | ice_cream | 0.12 | yes |
| Tokyo Tower | none | macarons | 0.13 | yes |

Lowest in-scope top-1: **0.46** (french fries). Highest out-of-scope top-1: **0.37** (tempura → onion_rings).

## Decision

`LOW_CONFIDENCE_THRESHOLD = 0.4` sits inside that 0.37–0.46 gap. At 0.4 the page flags 5/5 out-of-scope images
and flags none of the 11 in-scope ones.

## Limits

- 16 images, one photo per class, all clean product-style shots. Real user photos (dim light, partial plates,
  mixed dishes) are harder, so in-scope images can plausibly score below 0.4 and get wrongly flagged.
- Flagging only adds a warning; it never blocks the user, so a false flag costs far less than a false pass.
- The 0.37 tempura case is a near miss: fried food genuinely resembles onion rings. Do not read this threshold as a
  reliable "is this in the 101 classes" classifier.
