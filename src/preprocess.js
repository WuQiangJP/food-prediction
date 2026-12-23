// Deterministic preprocessing that matches the training pipeline:
// PIL bilinear resize (shorter side 256) -> center crop 224 -> ImageNet normalisation.
// The canvas drawImage resampler is NOT used for the resize step: its kernel differs from PIL
// and measurably changes predictions, so the bilinear pass is implemented explicitly here.

export const MODEL_INPUT_SIZE = 224;
export const RESIZE_SHORT_SIDE = 256;

// Guards against inputs that would allocate hundreds of megabytes during the resize passes.
export const MAX_SOURCE_PIXELS = 40000000;
export const MAX_ASPECT_RATIO = 8;

const MEAN = [0.485, 0.456, 0.406];
const STD = [0.229, 0.224, 0.225];

// One weight row per output pixel, mirroring PIL's precompute_coeffs() for the bilinear filter
// (support 1.0, center = (o + 0.5) * scale, filterscale = max(scale, 1)).
export function bilinearCoefficients(inSize, outSize) {
  if (!Number.isInteger(inSize) || !Number.isInteger(outSize) || inSize < 1 || outSize < 1) {
    throw new RangeError('RESIZE_DIMENSION_INVALID');
  }
  const scale = inSize / outSize;
  const filterScale = Math.max(scale, 1);
  const support = filterScale;
  const rows = [];
  for (let out = 0; out < outSize; out += 1) {
    const center = (out + 0.5) * scale;
    let start = Math.floor(center - support + 0.5);
    if (start < 0) start = 0;
    let end = Math.ceil(center + support - 0.5);
    if (end > inSize) end = inSize;
    const taps = [];
    let total = 0;
    for (let index = start; index < end; index += 1) {
      const distance = Math.abs((index + 0.5 - center) / filterScale);
      const weight = distance < 1 ? 1 - distance : 0;
      if (weight > 0) {
        taps.push([index, weight]);
        total += weight;
      }
    }
    if (total === 0) {
      const fallback = Math.min(inSize - 1, Math.max(0, Math.floor(center)));
      rows.push([[fallback, 1]]);
    } else {
      rows.push(taps.map(([index, weight]) => [index, weight / total]));
    }
  }
  return rows;
}

// source: { data: Uint8Array/Array of packed RGB, width, height }
export function resizeBilinear(source, outWidth, outHeight) {
  const { data, width, height } = source;
  if (!data || data.length !== width * height * 3) {
    throw new TypeError('RGB_BUFFER_INVALID');
  }
  const rowCoefficients = bilinearCoefficients(height, outHeight);
  const columnCoefficients = bilinearCoefficients(width, outWidth);
  const vertical = new Float32Array(width * outHeight * 3);
  for (let y = 0; y < outHeight; y += 1) {
    const taps = rowCoefficients[y];
    for (let x = 0; x < width; x += 1) {
      let red = 0;
      let green = 0;
      let blue = 0;
      for (const [sourceY, weight] of taps) {
        const offset = (sourceY * width + x) * 3;
        red += data[offset] * weight;
        green += data[offset + 1] * weight;
        blue += data[offset + 2] * weight;
      }
      const target = (y * width + x) * 3;
      vertical[target] = red;
      vertical[target + 1] = green;
      vertical[target + 2] = blue;
    }
  }
  const out = new Uint8Array(outWidth * outHeight * 3);
  for (let y = 0; y < outHeight; y += 1) {
    for (let x = 0; x < outWidth; x += 1) {
      let red = 0;
      let green = 0;
      let blue = 0;
      for (const [sourceX, weight] of columnCoefficients[x]) {
        const offset = (y * width + sourceX) * 3;
        red += vertical[offset] * weight;
        green += vertical[offset + 1] * weight;
        blue += vertical[offset + 2] * weight;
      }
      const target = (y * outWidth + x) * 3;
      out[target] = Math.round(Math.min(255, Math.max(0, red)));
      out[target + 1] = Math.round(Math.min(255, Math.max(0, green)));
      out[target + 2] = Math.round(Math.min(255, Math.max(0, blue)));
    }
  }
  return { data: out, width: outWidth, height: outHeight };
}

export function centerCrop(source, size = MODEL_INPUT_SIZE) {
  const { data, width, height } = source;
  if (width < size || height < size) {
    throw new RangeError('CROP_TOO_SMALL');
  }
  const left = Math.floor((width - size) / 2);
  const top = Math.floor((height - size) / 2);
  const out = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const from = ((y + top) * width + (x + left)) * 3;
      const to = (y * size + x) * 3;
      out[to] = data[from];
      out[to + 1] = data[from + 1];
      out[to + 2] = data[from + 2];
    }
  }
  return { data: out, width: size, height: size, left, top };
}

export function toModelTensor(source) {
  const { data, width, height } = source;
  const pixels = width * height;
  const tensor = new Float32Array(pixels * 3);
  for (let index = 0; index < pixels; index += 1) {
    for (let channel = 0; channel < 3; channel += 1) {
      tensor[channel * pixels + index] = (data[index * 3 + channel] / 255 - MEAN[channel]) / STD[channel];
    }
  }
  return tensor;
}

export function preprocess(source) {
  const { width: sourceWidth, height: sourceHeight } = source;
  if (!sourceWidth || !sourceHeight) throw new RangeError('IMAGE_DIMENSION_INVALID');
  if (sourceWidth * sourceHeight > MAX_SOURCE_PIXELS) throw new RangeError('IMAGE_TOO_LARGE');
  if (Math.max(sourceWidth, sourceHeight) / Math.min(sourceWidth, sourceHeight) > MAX_ASPECT_RATIO) {
    throw new RangeError('IMAGE_ASPECT_UNSUPPORTED');
  }
  const shortest = Math.min(source.width, source.height);
  const scale = RESIZE_SHORT_SIDE / shortest;
  const width = Math.round(source.width * scale);
  const height = Math.round(source.height * scale);
  const resized = resizeBilinear(source, width, height);
  const crop = centerCrop(resized, MODEL_INPUT_SIZE);
  return { tensor: toModelTensor(crop), crop: { left: crop.left, top: crop.top }, resized: { width, height } };
}

export function rgbFromImageData(imageData) {
  const { data, width, height } = imageData;
  const rgb = new Uint8Array(width * height * 3);
  for (let index = 0, source = 0; index < rgb.length; index += 3, source += 4) {
    rgb[index] = data[source];
    rgb[index + 1] = data[source + 1];
    rgb[index + 2] = data[source + 2];
  }
  return { data: rgb, width, height };
}
