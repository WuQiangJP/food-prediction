# 第三方来源与用途说明 / Third-party notices

本文件记录本项目使用的模型与数据的来源、许可状态与用途边界。项目用于个人学习与学术展示。
This file records where the model and data come from, their licensing status, and the intended use.
This project is a personal learning and academic presentation demo.

## 0. LICENSE 适用范围 / Scope of the LICENSE

- 本仓库的 [MIT License](LICENSE) **只覆盖本项目原创的源代码**（HTML、CSS、JavaScript、测试与文档）。
- The [MIT License](LICENSE) in this repository covers **only the original source code authored for this project** (HTML, CSS, JavaScript, tests and documentation).
- 以下内容**不在** MIT 许可范围内，各自遵循其原有条款 / The following are **not** covered by the MIT license and keep their own terms:
  - `models/mobilenet_v2_food101.onnx` — 模型权重，见第 1 节 / model weights, see section 1
  - `vendor/onnxruntime/` — ONNX Runtime Web 1.31.1，MIT，版权归 Microsoft / copyright Microsoft
  - Food-101 的 101 个类别名称与数据条款 / the Food-101 class names and dataset terms, see section 2
  - 营养成分表数据，见第 3 节 / nutrition table data, see section 3

## 1. 识别模型 / Recognition model

- 结构：MobileNetV2，在 Food-101 的 101 个类别上微调。
- 原始权重与训练代码：
  - GitHub: https://github.com/AlexKoff88/mobilenetv2_food101（Apache-2.0）
  - Hugging Face: https://huggingface.co/AlexKoff88/mobilenet_v2_food101
- 本项目使用的权重来源：该仓库发布的训练检查点 `pytorch_model.bin`（`epoch 27`，`best_acc1 = 76.35`）。
- 重新导出说明：作者同时发布的 ONNX 文件缺少 BatchNorm，前向激活会衰减到约 `1e-9`，无法使用。
  本项目在 2026-12-23 用 PyTorch 从该检查点按标准 `torch.onnx.export`（opset 17）重新导出，
  与 torch 输出的最大绝对差为 `9.06e-06`，argmax 完全一致。详细记录见 `SOURCES.md`。
- 当前权重文件：`models/mobilenet_v2_food101.onnx`，9,386,828 bytes，
  SHA-256 `4e027088e8e0779308ab3ed8dcb7f3f8d0f50fd4ba665ec670b07beffd6abce5`。
- 推理运行时：`onnxruntime-web` 1.31.1（MIT），其 WASM 与入口文件复制到 `vendor/onnxruntime/`。
- 注意：Apache-2.0 是该仓库作者对代码与权重文件本身的许可声明，不改变下述 Food-101 数据条款。

## 2. 训练数据 / Training data

- Food-101：101 个食物类别、101,000 张照片，图片来自 Foodspotting 用户上传。
- 引用：

  ```
  @inproceedings{bossard14,
    title = {Food-101 -- Mining Discriminative Components with Random Forests},
    author = {Bossard, Lukas and Guillaumin, Matthieu and Van Gool, Luc},
    booktitle = {European Conference on Computer Vision},
    year = {2014}
  }
  ```

- 数据条款原文（ETH Zurich 数据集卡片，逐字引用）：

  > The Food-101 data set consists of images from Foodspotting which are not property of the Federal
  > Institute of Technology Zurich (ETHZ). Any use beyond scientific fair use must be negociated with
  > the respective picture owners according to the Foodspotting terms of use.

- **本仓库不包含任何 Food-101 图片或数据集文件**，只包含重新导出的模型权重、类别名与项目代码。

## 3. 营养数据 / Nutrition values

- `data/foods.js` 中的热量区间为 **illustrative（界面演示用）**，未经营养学核验，
  不是测量值、权威数据或学术结论，不得用于医疗、饮食指导或精确摄入量判定。

## 4. 用途边界 / Intended use

- 本项目用于个人学习与学术展示（演示照片识别流程与热量区间的界面交互）。
- 不用于商业用途，不作为营养、医疗或食品安全判断工具。
- 若日后对外公开发布（公开可访问的站点或公开分发权重），需要重新评估 Food-101 数据条款的适用范围，
  仅附来源引用并不等同于取得照片权利人的授权。

## 5. 栄養データ / Nutrition reference values

- 出典：文部科学省「日本食品標準成分表（八訂）増補2023年」
  https://www.mext.go.jp/a_menu/syokuhinseibun/mext_00001.html
- ライセンス：公共データ利用規約（第1.0版、CC BY 4.0 互換）。成分データは自由に利用可能で、出典の明示が求められています。加工した場合は加工した旨の記載が必要です。
- 本プロジェクトでの加工：直接対応する食品は公表値をそのまま使用し食品番号を併記、調理済み食品がない料理は成分表の食材を100 g当たりに換算して加重平均し-10%/+10%の幅で表示、対応が定められない料理は「データなし」と表示。
- 出典表記（MEXT 指定文言）：日本食品標準成分表（八訂）増補2023年（文部科学省）を加工して作成
