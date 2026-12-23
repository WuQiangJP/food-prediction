import { mapPredictions } from './food101.js';
import { MAX_SOURCE_PIXELS, MODEL_INPUT_SIZE, preprocess, rgbFromImageData } from './preprocess.js';

// MobileNetV2 fine-tuned on Food-101 (101 classes), re-exported 2026-12-23 from the
// published training checkpoint. Inference runs locally in this browser; the photo never leaves the device.
// Resolved against this module so the paths keep working under a subdirectory deployment.
const MODEL_URL = new URL('../models/mobilenet_v2_food101.onnx', import.meta.url).href;
const RUNTIME_URL = new URL('../vendor/onnxruntime/ort.wasm.min.mjs', import.meta.url).href;
const RUNTIME_ASSET_DIR = new URL('../vendor/onnxruntime/', import.meta.url).href;

export class ModelUnavailableError extends Error {
  constructor(cause) {
    super('MODEL_UNAVAILABLE');
    this.name = 'ModelUnavailableError';
    this.code = 'MODEL_UNAVAILABLE';
    this.cause = cause;
  }
}

let runtimePromise = null;
let sessionPromise = null;

function loadRuntime() {
  if (!runtimePromise) {
    runtimePromise = import(RUNTIME_URL)
      .then((ort) => {
        ort.env.wasm.wasmPaths = RUNTIME_ASSET_DIR;
        ort.env.wasm.numThreads = 1;
        ort.env.wasm.proxy = false;
        return ort;
      })
      .catch((error) => {
        runtimePromise = null;
        throw new ModelUnavailableError(error);
      });
  }
  return runtimePromise;
}

export function loadModel() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      const ort = await loadRuntime();
      return ort.InferenceSession.create(MODEL_URL, { executionProviders: ['wasm'] });
    })().catch((error) => {
      sessionPromise = null;
      throw error instanceof ModelUnavailableError ? error : new ModelUnavailableError(error);
    });
  }
  return sessionPromise;
}

function assertFiniteLogits(logits) {
  if (!logits || logits.length === 0) throw new TypeError('MODEL_OUTPUT_INVALID');
  for (const value of logits) {
    if (!Number.isFinite(value)) throw new TypeError('MODEL_OUTPUT_INVALID');
  }
}

function softmax(logits) {
  let maximum = -Infinity;
  for (const value of logits) if (value > maximum) maximum = value;
  let total = 0;
  const out = new Float32Array(logits.length);
  for (let index = 0; index < logits.length; index += 1) {
    const value = Math.exp(logits[index] - maximum);
    out[index] = value;
    total += value;
  }
  for (let index = 0; index < out.length; index += 1) out[index] /= total;
  return out;
}

// Draws the decoded bitmap at its natural size (no scaling, so no resampling happens here),
// then hands the raw pixels to the deterministic preprocessor.
function bitmapToRgb(bitmap) {
  const width = bitmap.width || bitmap.naturalWidth;
  const height = bitmap.height || bitmap.naturalHeight;
  if (!width || !height) throw new TypeError('PHOTO_DECODE_FAILED');
  // A 10 MB upload can still decode to a gigantic bitmap; refuse before allocating a canvas.
  if (width * height > MAX_SOURCE_PIXELS) throw new TypeError('PHOTO_UNSUPPORTED');
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new TypeError('PHOTO_DECODE_FAILED');
  context.drawImage(bitmap, 0, 0);
  return rgbFromImageData(context.getImageData(0, 0, width, height));
}

// Prefetching trades bandwidth for latency: the visitor downloads about 23 MB while the page is
// idle instead of waiting on the first click. Visitors who asked to save data, or who are on a very
// slow connection, keep the original on-demand behaviour.
export function shouldPrefetchModel(connection) {
  if (!connection) return true;
  if (connection.saveData === true) return false;
  return connection.effectiveType !== "slow-2g" && connection.effectiveType !== "2g";
}

export function scheduleModelPrefetch({ connection = globalThis.navigator?.connection, delayMs = 0 } = {}) {
  if (!shouldPrefetchModel(connection)) return false;
  const start = () => {
    // A failure here stays silent: the error is only surfaced when the visitor asks for recognition.
    loadModel().catch(() => {});
  };
  if (delayMs > 0) {
    setTimeout(start, delayMs);
    return true;
  }
  if (typeof requestIdleCallback === "function") {
    requestIdleCallback(start, { timeout: 3000 });
  } else {
    setTimeout(start, 1500);
  }
  return true;
}

export async function recognizeFood(photo, { topK = 5 } = {}) {
  if (!photo) throw new TypeError('PHOTO_REQUIRED');
  if (typeof createImageBitmap !== 'function') throw new TypeError('IMAGE_DECODING_UNAVAILABLE');
  let bitmap;
  try {
    bitmap = await createImageBitmap(photo);
  } catch (error) {
    throw new TypeError('PHOTO_DECODE_FAILED');
  }
  try {
    const rgb = bitmapToRgb(bitmap);
    let tensor;
    try {
      ({ tensor } = preprocess(rgb));
    } catch (error) {
      if (error instanceof RangeError) throw new TypeError('PHOTO_UNSUPPORTED');
      throw error;
    }
    const ort = await loadRuntime();
    const session = await loadModel();
    const feeds = {
      [session.inputNames[0]]: new ort.Tensor('float32', tensor, [1, 3, MODEL_INPUT_SIZE, MODEL_INPUT_SIZE]),
    };
    const output = await session.run(feeds);
    const logits = output[session.outputNames[0]].data;
    assertFiniteLogits(logits);
    return mapPredictions(softmax(logits), { topK });
  } finally {
    if (bitmap && typeof bitmap.close === 'function') bitmap.close();
  }
}
