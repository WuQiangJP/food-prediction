import test from "node:test";
import assert from "node:assert/strict";
import { bilinearCoefficients, centerCrop, preprocess, resizeBilinear, rgbFromImageData, toModelTensor } from "../src/preprocess.js";

function solid(width, height, rgb) {
  const data = new Uint8Array(width * height * 3);
  for (let index = 0; index < width * height; index += 1) {
    data[index * 3] = rgb[0];
    data[index * 3 + 1] = rgb[1];
    data[index * 3 + 2] = rgb[2];
  }
  return { data, width, height };
}

test("bilinear weights are normalised and inside the source bounds", () => {
  for (const [input, output] of [[256, 224], [512, 341], [224, 224], [100, 250]]) {
    const rows = bilinearCoefficients(input, output);
    assert.equal(rows.length, output);
    for (const row of rows) {
      const total = row.reduce((sum, [, weight]) => sum + weight, 0);
      assert.ok(Math.abs(total - 1) < 1e-9, `${input}->${output} total ${total}`);
      for (const [index] of row) {
        assert.ok(index >= 0 && index < input);
      }
    }
  }
});

test("an identity resize keeps the pixel values", () => {
  const source = solid(4, 4, [10, 120, 250]);
  const resized = resizeBilinear(source, 4, 4);
  assert.deepEqual(Array.from(resized.data.slice(0, 3)), [10, 120, 250]);
});

test("center crop keeps the middle and reports the offsets", () => {
  const source = solid(256, 256, [1, 2, 3]);
  const crop = centerCrop(source, 224);
  assert.equal(crop.width, 224);
  assert.equal(crop.left, 16);
  assert.equal(crop.top, 16);
  assert.equal(crop.data.length, 224 * 224 * 3);
});

test("crop rejects images smaller than the model input", () => {
  assert.throws(() => centerCrop(solid(10, 10, [0, 0, 0]), 224), (error) => error.message === "CROP_TOO_SMALL");
});

test("the tensor is CHW and normalised with the ImageNet statistics", () => {
  const crop = centerCrop(solid(224, 224, [255, 0, 128]), 224);
  const tensor = toModelTensor(crop);
  assert.equal(tensor.length, 3 * 224 * 224);
  assert.ok(Math.abs(tensor[0] - (1 - 0.485) / 0.229) < 1e-5);
  assert.ok(Math.abs(tensor[224 * 224] - (0 - 0.456) / 0.224) < 1e-5);
});

test("preprocessing resizes the shorter side to 256 and crops to 224", () => {
  const result = preprocess(solid(512, 384, [90, 90, 90]));
  assert.deepEqual(result.resized, { width: 341, height: 256 });
  assert.equal(result.tensor.length, 3 * 224 * 224);
  assert.deepEqual(result.crop, { left: 58, top: 16 });
});

test("image data is unpacked from RGBA to packed RGB", () => {
  const rgba = new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 255]);
  const rgb = rgbFromImageData({ data: rgba, width: 2, height: 1 });
  assert.deepEqual(Array.from(rgb.data), [1, 2, 3, 4, 5, 6]);
});

test("absurdly large or extremely elongated inputs are rejected instead of allocating them", () => {
  const huge = { data: new Uint8Array(0), width: 9000, height: 9000 };
  assert.throws(() => preprocess(huge), (error) => error.message === "IMAGE_TOO_LARGE");
  const panorama = { data: new Uint8Array(0), width: 8000, height: 200 };
  assert.throws(() => preprocess(panorama), (error) => error.message === "IMAGE_ASPECT_UNSUPPORTED");
  const empty = { data: new Uint8Array(0), width: 0, height: 0 };
  assert.throws(() => preprocess(empty), (error) => error.message === "IMAGE_DIMENSION_INVALID");
});
