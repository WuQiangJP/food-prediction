# Food Prism

Food photo recognition and calorie-range estimation that runs entirely inside the visitor's browser.

[Live demo](https://foodprism.darkdragon.me) · [日本語の説明 / Japanese documentation](README.ja.md)

---

## What it does

1. Pick a food photo. The file never leaves the device.
2. A MobileNetV2 classifier trained on Food-101 returns the top-5 candidate dishes with confidences.
3. Confirm or change the dish, enter a portion in grams, and get a calorie **range** rather than a single number.
4. Everything — image decoding, resize, normalization, inference, and the calorie arithmetic — happens client-side through ONNX Runtime Web compiled to WebAssembly.

No backend, no database, no uploads, no analytics.

## Screenshots

Homepage. English by default, a Japanese toggle in the header, and a link to the Japanese documentation in the footer.

![Homepage](docs/home.png)

Recognition result. Five candidates with confidences, the chosen dish highlighted, and the calorie range for a 200 g portion.

![Recognition result](docs/result.png)

## Why it exists

An academic coursework demo (2026, Tokyo) asking one question: can a food classifier plus an official nutrition table be shipped as a plain static page, with inference running on the visitor's machine, and stay honest about what it does not know?

The answer so far: yes, with explicit caveats that are visible in the interface rather than buried in a README.

## How it works

| Stage | Implementation |
|---|---|
| Preprocessing | Short side resized to 256 px, center crop 224 px, ImageNet mean/std normalization. Resize is a deterministic re-implementation of the PIL bilinear kernel (support 1.0, `center = (o + 0.5) * scale`, two-pass accumulation). Canvas `drawImage` scaling is measurably worse and was rejected. |
| Model | MobileNetV2 with a 101-way head, exported to ONNX (9.0 MiB), input `[1, 3, 224, 224]`, output `[1, 101]` logits. |
| Runtime | `onnxruntime-web` 1.31.1, WebAssembly backend, self-hosted under `vendor/onnxruntime/`. No CDN, no cross-origin fetch. |
| Label mapping | Each of the 101 Food-101 classes maps 1:1 to a dish entry, so recognition output is never silently reshaped into a different dish. |
| Nutrition | Values derived from the Japanese Standard Tables of Food Composition (8th edition, 2023 supplement), published by MEXT. |
| Ranges | 22 dishes use published per-100 g values directly; 60 are estimated by weighting listed ingredients and rounding to a ±10% band; 19 have no counterpart in the table and are shown as "no data" and cannot be computed. |

## Confidence threshold

The classifier has no "not a food in this list" class, so weak predictions are flagged instead of hidden:

- Top-1 below **0.40** → candidates stay visible, but tagged as low confidence with a warning.
- The threshold was calibrated on 16 images: the lowest in-scope top-1 was 0.46, the highest out-of-scope top-1 was 0.37. See [CALIBRATION.md](CALIBRATION.md).
- This is a hint, not a reliable in/out-of-scope classifier. A real recipe photo of chicken with enoki mushrooms scored 0.43 for "pad thai" and was **not** flagged.

## Recognition accuracy — read before citing any number

Eight photos: top-1 7/8, top-5 8/8. That is a sanity check that the pipeline works, **not** a benchmark and not an accuracy claim. No multi-dish scenes, no low-light set, no per-class evaluation.

## Privacy

- Photos are read locally with `FileReader` and decoded in the browser; nothing is uploaded.
- The only network traffic is the page's own static assets.
- No cookies, no analytics, no third-party scripts, no server-side logic.

## Tech stack

Static HTML, CSS and ES modules · ONNX Runtime Web (WebAssembly) · MobileNetV2 · Food-101 · Cloudflare Pages (direct upload, static hosting only).

## Run locally

```bash
git clone https://github.com/WuQiangJP/food-prediction.git
cd food-prediction
python3 -m http.server 8000
# open http://127.0.0.1:8000/
```

A plain static file server is enough. `file://` will not work because the page uses ES modules and fetches the model.

## Tests

```bash
npm test        # 38 tests: preprocessing, label mapping, nutrition data, i18n keys, model adapter
npm run check   # syntax check of every module
```

Node 18+ is required. The browser tests were run separately with Playwright.

## Project layout

```
index.html                 single page, English by default, Japanese toggle
styles.css
src/app.js                 UI state, i18n, recognition flow
src/model-adapter.js       lazy ONNX Runtime loading, warm prefetch
src/preprocess.js          PIL-compatible deterministic preprocessing
src/food101.js             101 labels, 1:1 dish mapping, confidence threshold
src/nutrition.js           calorie range arithmetic
data/foods.js              dish entries derived from the nutrition dataset
data/food101-nutrition.js  101 nutrition records with provenance
models/                    MobileNetV2 ONNX weights
vendor/onnxruntime/        self-hosted WebAssembly runtime
tests/                     Node test suite
```

## Data sources and attribution

- Nutrition values: Japanese Standard Tables of Food Composition (8th edition, 2023 supplement), MEXT. Processed and re-published here under the Public Data Terms of Use; attribution string: 「日本食品標準成分表（八訂）増補2023年（文部科学省）を加工して作成」.
- Class taxonomy: Food-101 (Bossard et al., ECCV 2014).
- Model weights and licensing: see [NOTICE.md](NOTICE.md) and [SOURCES.md](SOURCES.md).

## License

Source code in this repository is released under the MIT License, see [LICENSE](LICENSE).

The model weights (`models/mobilenet_v2_food101.onnx`), the bundled WebAssembly runtime under `vendor/onnxruntime/`, and the Food-101 class taxonomy are **not** covered by that license and keep their own terms, see [NOTICE.md](NOTICE.md).

## Documentation

- [README.ja.md](README.ja.md) — Japanese documentation
- [CALIBRATION.md](CALIBRATION.md) — how the confidence threshold was chosen
- [SOURCES.md](SOURCES.md) — file hashes, upstream sources, verification records
- [NOTICE.md](NOTICE.md) — licensing and attribution

## Keywords

food recognition · food image classification · calorie estimation · nutrition estimation · ONNX Runtime Web · WebAssembly · in-browser inference · client-side machine learning · MobileNetV2 · Food-101 · privacy-preserving · static site · Cloudflare Pages
