import { DATA_STATUS, FOODS } from "../data/foods.js";
import { calculateCalorieRange, MAX_PORTION_GRAMS } from "./nutrition.js";
import { recognizeFood, scheduleModelPrefetch } from "./model-adapter.js";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const messages = {
  ja: {
    pageTitle: "Food Prism | 学術デモ",
    eyebrow: "学術プロジェクト / Academic project",
    subtitle: "写真から食品を確認し、カロリーの幅を試算するデモ",
    noticeTitle: "デモ用データのお知らせ",
    noticeBody: "栄養値は日本食品標準成分表（八訂）増補2023年（文部科学省）を加工して作成しています。22 品は成分表の値、60 品は材料からの推定、19 品はデータなしです。認識は MobileNetV2（Food-101 / 101 クラス）をこのブラウザー内で実行します。",
    modelBadge: "Food-101 / 101 クラス（ローカル推論）",
    photoTitle: "写真を選ぶ",
    photoDescription: "画像はこのブラウザー内だけで処理されます。",
    uploadAction: "写真を選択",
    uploadHint: "JPG、PNG など / 最大 10 MB",
    clearPhoto: "写真を削除",
    recognizeAction: "写真を認識",
    modelIdle: "写真を選択すると認識できます。処理はこのブラウザー内で完結します。",
    modelError: "認識できませんでした。写真は保持されています。下の手動選択で計算フローを確認できます。",
    modelLoading: "モデルを読み込んで認識しています。初回は数秒かかることがあります。",
    modelUncovered: (label) => `認識結果「${label}」はこのデモの食品リストにありません。下の食品欄から選んでください。`,
    modelSelected: (name) => `${name} を選択しました。分量を確認して計算してください。`,
    candidateHint: "候補を選ぶと下の食品欄に反映されます。",
    approximateTag: "近似",
    noData: "データなし",
    lowConfidenceTag: "低信頼",
    lowConfidenceMessage: "確信度が低いため、この料理はデモの対象外かもしれません。候補は参考程度にご覧ください。",
    noDataMessage: "この食品の栄養データは未収録です。別の食品を選んでください。",
    modelUnavailable: "モデルを読み込めませんでした。通信環境を確認して再試行してください。写真は保持されています。",
    photoUnsupported: "この写真は大きすぎるか、縦横比が極端です。別の写真を選んでください。",
    confirmTitle: "食品と分量を確認",
    confirmDescription: "認識結果ではなく、手動で選択して計算フローを確認できます。",
    foodLabel: "食品",
    portionLabel: "分量（g）",
    portionHint: "1〜2000 g の整数または小数を入力できます。",
    calculateAction: "カロリーの幅を計算",
    resultTitle: "計算結果",
    resultDescription: "入力した分量と、食品成分表にもとづく参考値から算出した概算です。",
    resultDisclaimer: "この値は食品成分表をもとにした推定値です。医療・栄養指導・正確な摂取量の判定には使用できません。",
    footer: "ローカル処理 / 写真はアップロードされません / モデル: MobileNetV2 + Food-101（Bossard et al., ECCV 2014）",
    fileTooLarge: "ファイルが大きすぎます。10 MB 以下の画像を選択してください。",
    fileTypeInvalid: "画像ファイルを選択してください。",
    fileReadError: "写真を読み込めませんでした。別の画像を試してください。",
    foodRequired: "食品を選択してください。",
    portionInvalid: `分量は 0 より大きく ${MAX_PORTION_GRAMS} g 以下の数値で入力してください。`,
    calculationError: "計算できませんでした。食品と分量を確認してください。",
    portionText: (grams) => `分量: ${grams} g`,
    calorieText: (minimum, maximum) => `${minimum}–${maximum} kcal`,
    formulaText: (food, grams, range) => `${food.name.ja} / ${food.name.en}: ${grams} g × ${range[0]}–${range[1]} kcal / 100 g`,
  },
  en: {
    pageTitle: "Food Prism | Academic demo",
    eyebrow: "Academic project / 学術プロジェクト",
    subtitle: "Confirm food from a photo and explore an estimated calorie range",
    noticeTitle: "Illustrative demo data",
    noticeBody: "Nutrition values are derived from the Japanese Standard Tables of Food Composition (8th ed., 2023 supplement, MEXT): 22 published values, 60 estimates from ingredients, 19 dishes without data. Recognition runs MobileNetV2 (Food-101 / 101 classes) inside this browser.",
    modelBadge: "Food-101 / 101 classes (local inference)",
    photoTitle: "Choose a photo",
    photoDescription: "The image is processed only in this browser.",
    uploadAction: "Choose a photo",
    uploadHint: "JPG, PNG, etc. / Maximum 10 MB",
    clearPhoto: "Remove photo",
    recognizeAction: "Recognize photo",
    modelIdle: "Choose a photo to run recognition. Processing stays in this browser.",
    modelError: "Recognition failed. Your photo is preserved; use the manual selection below to test the calculation flow.",
    modelLoading: "Loading the model and running recognition. The first run can take a few seconds.",
    modelUncovered: (label) => `The model returned “${label}”, which is not in this demo food list. Pick a food manually below.`,
    modelSelected: (name) => `${name} selected. Check the portion and calculate.`,
    candidateHint: "Choosing a candidate fills the food field below.",
    approximateTag: "approx.",
    noData: "no data",
    lowConfidenceTag: "low confidence",
    lowConfidenceMessage: "Confidence is low, so this dish may be outside the demo scope. Treat the candidates as hints only.",
    noDataMessage: "No nutrition reference value is available for this dish. Choose another food.",
    modelUnavailable: "The model could not be loaded. Check the connection and try again. Your photo is preserved.",
    photoUnsupported: "This photo is too large or extremely elongated. Choose another photo.",
    confirmTitle: "Confirm food and portion",
    confirmDescription: "Select manually to test the flow; this is not a recognition result.",
    foodLabel: "Food",
    portionLabel: "Portion (g)",
    portionHint: "Enter a number greater than 0 and up to 2000 g.",
    calculateAction: "Calculate calorie range",
    resultTitle: "Calculation result",
    resultDescription: "An estimate from your portion and reference values based on the food composition tables.",
    resultDisclaimer: "An estimate only, not a medical, dietary, or precise intake assessment.",
    footer: "Local processing / No photo upload / Model: MobileNetV2 + Food-101 (Bossard et al., ECCV 2014)",
    fileTooLarge: "The file is too large. Choose an image no larger than 10 MB.",
    fileTypeInvalid: "Choose an image file.",
    fileReadError: "The photo could not be read. Try another image.",
    foodRequired: "Select a food.",
    portionInvalid: `Enter a portion greater than 0 and no more than ${MAX_PORTION_GRAMS} g.`,
    calculationError: "The calculation could not be completed. Check the food and portion.",
    portionText: (grams) => `Portion: ${grams} g`,
    calorieText: (minimum, maximum) => `${minimum}–${maximum} kcal`,
    formulaText: (food, grams, range) => `${food.name.en} / ${food.name.ja}: ${grams} g × ${range[0]}–${range[1]} kcal / 100 g`,
  },
};

const state = {
  language: "en",
  photoUrl: null,
  photoFile: null,
  lastResult: null,
  lastFood: null,
};

const elements = {
  foodSelect: document.querySelector("#food-select"),
  portionInput: document.querySelector("#portion-input"),
  form: document.querySelector("#nutrition-form"),
  formError: document.querySelector("#form-error"),
  fileError: document.querySelector("#file-error"),
  fileInput: document.querySelector("#photo-input"),
  previewContainer: document.querySelector("#preview-container"),
  preview: document.querySelector("#photo-preview"),
  fileName: document.querySelector("#file-name"),
  clearPhoto: document.querySelector("#clear-photo"),
  recognizeButton: document.querySelector("#recognize-button"),
  modelMessage: document.querySelector("#model-message"),
  modelCandidates: document.querySelector("#model-candidates"),
  resultPanel: document.querySelector("#result-panel"),
  resultFood: document.querySelector("#result-food"),
  resultPortion: document.querySelector("#result-portion"),
  resultCalories: document.querySelector("#result-calories"),
  resultFormula: document.querySelector("#result-formula"),
};

function t(key) {
  return messages[state.language][key];
}

function renderI18nMessage(element) {
  const message = t(element.dataset.i18n);
  if (typeof message !== "function") {
    element.textContent = message;
    return;
  }
  const argument = element.dataset.i18nArg;
  element.textContent = argument === undefined ? "" : message(argument);
}

function setMessage(element, key, isError = false, argument) {
  if (key) {
    element.dataset.i18n = key;
    if (argument === undefined) {
      delete element.dataset.i18nArg;
    } else {
      element.dataset.i18nArg = String(argument);
    }
    renderI18nMessage(element);
    element.hidden = false;
  } else {
    element.removeAttribute("data-i18n");
    element.textContent = "";
    element.hidden = true;
  }
  element.classList.toggle("is-error", isError);
}

function foodById(id) {
  return FOODS.find((food) => food.id === id) || null;
}

function renderFoodOptions() {
  const selected = elements.foodSelect.value;
  elements.foodSelect.replaceChildren();
  for (const food of FOODS) {
    const option = document.createElement("option");
    option.value = food.id;
    const base = `${food.name[state.language]} / ${food.name[state.language === "ja" ? "en" : "ja"]}`;
    const missing = food.kcalPer100g === null;
    option.textContent = missing ? `${base}（${t("noData")}）` : base;
    option.disabled = missing;
    elements.foodSelect.append(option);
  }
  const fallback = FOODS.find((food) => food.kcalPer100g !== null);
  elements.foodSelect.value = foodById(selected) && foodById(selected).kcalPer100g !== null ? selected : fallback.id;
}

function renderResult() {
  if (!state.lastResult || !state.lastFood) {
    elements.resultPanel.hidden = true;
    return;
  }
  const { minimumKcal, maximumKcal, portionGrams } = state.lastResult;
  elements.resultFood.textContent = `${state.lastFood.name[state.language]} / ${state.lastFood.name[state.language === "ja" ? "en" : "ja"]}`;
  elements.resultPortion.textContent = t("portionText")(portionGrams);
  elements.resultCalories.textContent = t("calorieText")(minimumKcal, maximumKcal);
  elements.resultFormula.textContent = t("formulaText")(state.lastFood, portionGrams, state.lastFood.kcalPer100g);
  elements.resultPanel.hidden = false;
}

function applyLanguage(language) {
  state.language = language === "en" ? "en" : "ja";
  document.documentElement.lang = state.language;
  document.title = t("pageTitle");
  for (const element of document.querySelectorAll("[data-i18n]")) {
    renderI18nMessage(element);
  }
  for (const button of document.querySelectorAll("[data-language]")) {
    const active = button.dataset.language === state.language;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  }
  renderFoodOptions();
  renderResult();
}

function clearPhoto() {
  if (state.photoUrl) URL.revokeObjectURL(state.photoUrl);
  state.photoUrl = null;
  state.photoFile = null;
  elements.fileInput.value = "";
  elements.previewContainer.hidden = true;
  elements.preview.removeAttribute("src");
  elements.fileName.textContent = "";
  elements.recognizeButton.disabled = true;
  setMessage(elements.fileError, null);
  setMessage(elements.modelMessage, "modelIdle");
  clearCandidates();
}

async function handlePhoto(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  setMessage(elements.fileError, null);
  if (!file.type.startsWith("image/")) {
    clearPhoto();
    setMessage(elements.fileError, "fileTypeInvalid", true);
    return;
  }
  if (file.size > MAX_FILE_BYTES) {
    clearPhoto();
    setMessage(elements.fileError, "fileTooLarge", true);
    return;
  }

  clearPhoto();
  state.photoFile = file;
  state.photoUrl = URL.createObjectURL(file);
  elements.preview.onerror = () => {
    clearPhoto();
    setMessage(elements.fileError, "fileReadError", true);
  };
  elements.preview.src = state.photoUrl;
  elements.fileName.textContent = `${file.name} / ${file.type} / ${file.size} bytes`;
  elements.previewContainer.hidden = false;
  elements.recognizeButton.disabled = false;
  setMessage(elements.modelMessage, "modelIdle");
}

function clearCandidates() {
  elements.modelCandidates.replaceChildren();
  elements.modelCandidates.hidden = true;
}

function selectFoodFromCandidate(foodId) {
  const food = foodById(foodId);
  if (!food) return;
  if (food.kcalPer100g === null) {
    setMessage(elements.modelMessage, "noDataMessage", true);
    return;
  }
  elements.foodSelect.value = foodId;
  setMessage(elements.formError, null);
  invalidateResult();
  for (const button of elements.modelCandidates.querySelectorAll(".model-candidate")) {
    button.setAttribute("aria-pressed", String(button.dataset.foodId === foodId));
  }
  setMessage(elements.modelMessage, "modelSelected", false, `${food.name.ja} / ${food.name.en}`);
}

function renderCandidates(result) {
  clearCandidates();
  const candidates = result && Array.isArray(result.candidates) ? result.candidates : [];
  for (const candidate of candidates) {
    const food = foodById(candidate.foodId);
    if (!food) continue;
    const hasData = food.kcalPer100g !== null;
    const item = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.className = "model-candidate";
    button.dataset.foodId = candidate.foodId;
    button.setAttribute("aria-pressed", "false");
    const name = document.createElement("span");
    name.textContent = `${food.name[state.language]} / ${food.name[state.language === "ja" ? "en" : "ja"]}`;
    const confidence = document.createElement("span");
    confidence.className = "model-candidate-confidence";
    confidence.textContent = `${Math.round(candidate.confidence * 100)}%`;
    button.append(name, confidence);
    if (!hasData) {
      const missing = document.createElement("span");
      missing.className = "model-candidate-tag";
      missing.textContent = t("noData");
      button.append(missing);
      button.disabled = true;
      button.setAttribute("aria-disabled", "true");
    }
    if (result.lowConfidence) {
      const weak = document.createElement("span");
      weak.className = "model-candidate-tag is-warning";
      weak.textContent = t("lowConfidenceTag");
      button.append(weak);
    }
    if (candidate.approximation === "approximate") {
      const tag = document.createElement("span");
      tag.className = "model-candidate-tag";
      tag.textContent = t("approximateTag");
      button.append(tag);
    }
    button.title = `${candidate.modelLabel} / ${candidate.approximation}`;
    if (hasData) button.addEventListener("click", () => selectFoodFromCandidate(candidate.foodId));
    item.append(button);
    elements.modelCandidates.append(item);
  }
  elements.modelCandidates.classList.toggle("is-low-confidence", Boolean(result && result.lowConfidence));
  if (elements.modelCandidates.childElementCount > 0) elements.modelCandidates.hidden = false;
}

async function handleRecognition() {
  if (!state.photoFile) return;
  elements.recognizeButton.disabled = true;
  clearCandidates();
  setMessage(elements.modelMessage, "modelLoading");
  try {
    const result = await recognizeFood(state.photoFile);
    renderCandidates(result);
    if (result.uncovered) {
      setMessage(elements.modelMessage, "modelUncovered", true, result.uncovered.label);
    } else if (result.candidates.length) {
      setMessage(elements.modelMessage, result.lowConfidence ? "lowConfidenceMessage" : "candidateHint", Boolean(result.lowConfidence));
    } else {
      setMessage(elements.modelMessage, "modelError", true);
    }
  } catch (error) {
    clearCandidates();
    const code = error && error.message;
    if (error && error.code === "MODEL_UNAVAILABLE") {
      setMessage(elements.modelMessage, "modelUnavailable", true);
    } else if (code === "PHOTO_UNSUPPORTED") {
      setMessage(elements.modelMessage, "photoUnsupported", true);
    } else if (code === "PHOTO_DECODE_FAILED") {
      setMessage(elements.modelMessage, "fileReadError", true);
    } else {
      setMessage(elements.modelMessage, "modelError", true);
    }
  } finally {
    elements.recognizeButton.disabled = !state.photoFile;
    // Disabling the button during the run drops focus to <body>; put it back on the next
    // actionable element so keyboard users do not have to tab from the top again.
    if (document.activeElement === document.body) {
      const firstCandidate = elements.modelCandidates.querySelector(".model-candidate");
      (firstCandidate || elements.recognizeButton).focus();
    }
  }
}

function invalidateResult() {
  state.lastResult = null;
  state.lastFood = null;
  renderResult();
}

function handleCalculation(event) {
  event.preventDefault();
  invalidateResult();
  setMessage(elements.formError, null);
  const food = foodById(elements.foodSelect.value);
  const rawPortion = elements.portionInput.value.trim();
  const portionGrams = Number(rawPortion);
  if (!rawPortion || !Number.isFinite(portionGrams)) {
    setMessage(elements.formError, "portionInvalid", true);
    return;
  }
  if (!food) {
    setMessage(elements.formError, "foodRequired", true);
    return;
  }
  try {
    state.lastResult = calculateCalorieRange(food, portionGrams);
    state.lastFood = food;
    renderResult();
  } catch (error) {
    state.lastResult = null;
    state.lastFood = null;
    renderResult();
    const key = error instanceof RangeError && error.message === "PORTION_OUT_OF_RANGE"
      ? "portionInvalid"
      : error instanceof TypeError && error.message === "NUMERIC_INPUT_INVALID"
        ? "portionInvalid"
        : error instanceof TypeError && error.message === "NO_DATA"
          ? "noDataMessage"
          : "calculationError";
    setMessage(elements.formError, key, true);
  }
}

for (const button of document.querySelectorAll("[data-language]")) {
  button.addEventListener("click", () => applyLanguage(button.dataset.language));
}
elements.fileInput.addEventListener("change", handlePhoto);
elements.clearPhoto.addEventListener("click", clearPhoto);
elements.recognizeButton.addEventListener("click", handleRecognition);
elements.form.addEventListener("submit", handleCalculation);
elements.foodSelect.addEventListener("change", () => {
  setMessage(elements.formError, null);
  invalidateResult();
});
elements.portionInput.addEventListener("input", () => {
  setMessage(elements.formError, null);
  invalidateResult();
});

if (DATA_STATUS.kind !== "sourced") {
  throw new Error("DEMO_DATA_STATUS_INVALID");
}
renderFoodOptions();
applyLanguage(state.language);
scheduleModelPrefetch();
