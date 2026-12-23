# 模型、数据与引用来源登记

> 面向使用者的来源与用途声明见 `NOTICE.md`；本文件保留核验过程与技术细节。

> 状态说明：以下是公开调研候选，不是“已集成、已授权或已验证可公网发布”的清单。MobileNetV2、Swin 与 Feast_Vision 三个候选均已下载到 `.tmp/` 并做过本地浏览器测试；正式页面仍未接入任何模型。三个候选各有独立阻断项：MobileNetV2 输出异常，Swin 超出 Pages 单文件限制，Feast_Vision 缺少许可证文件。公开学术展示前，必须逐项确认模型权重、训练数据、营养数据和图片的许可范围；仅附引用不一定获得再分发许可。

## 识别模型候选

### `onnx-community/swin-finetuned-food101-ONNX`

- 模型页：https://huggingface.co/onnx-community/swin-finetuned-food101-ONNX
- 基础模型：`aspis/swin-finetuned-food101`，在 Food-101 上微调的 Swin Transformer。
- 模型卡标注：`apache-2.0`、`library_name: transformers.js`；模型卡自报 Food-101 评估准确率约 92.10%，验证集约 91.36%。这些不是本项目的独立实测。
- 公开 API 核对的文件：`model_q4f16.onnx` 52,685,075 bytes、`model_q4.onnx` 60,448,784 bytes、`model_quantized.onnx` 93,297,500 bytes、`model.onnx` 352,389,545 bytes。
- 本地文件：`.tmp/candidate-swin/model_q4f16.onnx`；固定提交 `e5e50bfc6425aa546f3b4421ca8bd79d0dd610b8`；大小 52,685,075 bytes，SHA-256 `10e79986b7a2c42ce421c9003ceaff966c1b9a0899abbb789952421d9a40c476`，与官方 API 记录一致。
- 输入输出与预处理：输入 `pixel_values`，输出 `logits`，101 类；官方 `preprocessor_config.json` 指定 224×224、RGB、`1/255` 缩放及 ImageNet 均值/标准差。
- 标签包含 `sushi`、`sashimi`、`ramen`、`miso_soup`、`edamame`、`gyoza`、`takoyaki` 等，但不是完整日式菜系，也不输出热量。
- 当前状态：已下载到 `.tmp/`，尚未接入正式页面。2026-12-23 本地 Chromium/WASM 孤立测试通过：合成输入输出有限且随输入变化；8 张来自 Food-101 validation 的真实验证图片（beignets、prime_rib、ramen、sushi 各 2 张）在本轮自实现预处理下 Top-1 和 Top-5 均为 8/8，单张约 1.14 至 1.31 秒，外部请求为 0。预处理按官方配置中的尺寸、缩放和归一化参数自实现，尚未验证与官方 Transformers.js 的逐像素一致性。该结果只是小样本冒烟证据，不是整体准确率、日式覆盖或公开发布验收。
- 托管限制与已实测的绕开路径：`model_q4f16.onnx` 为 52,685,075 bytes，超过 Cloudflare Pages 单文件 25 MiB（26,214,400 bytes）限制，不能直接作为单个 Pages 静态文件发布。2026-12-23 实测该文件可从 Hugging Face 跨域读取：`resolve` 响应回显 `access-control-allow-origin`，重定向后的 CDN 响应为 `access-control-allow-origin: *`，`Range: bytes=0-1023` 返回 `206` 与 `content-range: bytes 0-1023/52685075`。因此「Pages 托管页面 + 固定提交跨域拉取权重」技术上可行，但会把第三方可用性、Hugging Face 条款与文件完整性校验引入运行链，需用户确认后才可实施；R2 或自定义静态域名是其他可选路径。
- 许可待确认：模型卡的 Apache-2.0 标注不能替代 Food-101 图片数据条款。Food-101 数据卡说明图片来自 Foodspotting，超出 scientific fair use 的使用需与图片所有者协商：https://huggingface.co/datasets/ethz/food101

### `ALOK158/Feast_Vision`（体积合规但许可缺失）

- 仓库：https://github.com/ALOK158/Feast_Vision ，固定提交 `c1113accdf9a0cd7fc4974c9c5a3f7d697df56f8`。
- 文件：`food_classifier_model/food_classifier.onnx`，**13,613,061 bytes**，在 Pages 单文件 25 MiB（26,214,400 bytes）限制内；本地 SHA-256 `a444c19ab39f17842adee5b847caa042c0842fd1c1667eea98e497eb4e17715b`，与固定提交下载一致。
- ONNX 接口：输入 `input`（float32，NHWC `[1,224,224,3]`），输出 `softmax_float32`（`[1,101]`）。
- 标签：`api/class_names.py` 与 `classes.json` 均为 101 个 Food-101 标签，已与官方 Food-101 顺序逐项比对，顺序完全一致、无差异。
- 预处理（依作者 `stream.py` 代码）：Pillow 将 RGB 图片双线性缩放到 224×224 后直接转 float32 **0 至 255 原始像素，不做 ImageNet 归一化**。本项目浏览器端按此口径自实现，尚未与 Pillow 做逐像素一致性比对。
- 本地浏览器实测（Chromium/WASM，孤立测试页，外部请求 0，失败请求 0）：8 张 Food-101 validation 图片（beignets、prime_rib、ramen、sushi 各 2 张）Top-1 与 Top-5 均为 **8/8**，单张约 **90.6 至 101.6 毫秒**，softmax 和为 1，最高置信度 0.913 至 1.000。
- 失败路径实测：几何非食物图、纯白、纯黑输入的输出均有限且和为 1，最大 softmax 概率仅约 0.029 至 0.039；无效文本文件在图片解码阶段被拒绝。模型只有 101 个食物输出，没有 unknown/非食物类别，因此低置信度阈值与「不是食物」的判定仍未被验证。
- 作者 README 自报约 85% 准确率；本项目未复现该数字，8/8 只是小样本冒烟结果。
- **许可阻断（决定性）**：README 有 MIT 徽章并写有 “License: MIT”，但仓库根目录没有 `LICENSE` 或 `LICENSE.md`，GitHub 许可证接口返回 404，且 `commits?path=LICENSE` 与 `commits?path=LICENSE.md` 均返回空数组，说明许可证从未由作者正式提交。README 自身的「MIT license declared」检查项仍标记为进行中。因此当前**不能视为已确认可公网分发的权重**，不得接入或发布。
- 训练数据条款独立适用：该权重在 Food-101 上训练，仍需处理 Food-101 图片条款。
- 类别映射限制：Food-101 没有「白米饭」与通用「沙拉」类别。`rice` 只能映射到 `fried_rice`，`salad` 只能映射到 `caesar_salad`/`greek_salad`/`caprese_salad`/`beet_salad`/`seaweed_salad` 等具体类别，映射口径必须先定，不能静默按精确识别展示。

### `AlexKoff88/mobilenet_v2_food101`

- 模型页：https://huggingface.co/AlexKoff88/mobilenet_v2_food101
- GitHub：https://github.com/AlexKoff88/mobilenetv2_food101
- GitHub README 自报 Top-1 为 76.3%，并提供 ONNX 导出脚本；仓库许可证为 Apache-2.0。该准确率不是本项目实测。
- 官方文件记录：`mobilenet_v2_food101.onnx` 为 9,835,830 bytes；本地下载文件的 SHA-256 为 `af237923fd4636f5c6156059e372871a2b63e4a851f377f1b92ae8c71d018890`，与官方提交记录一致。
- 导出代码核验：`export.py` 使用 `dummy_input = torch.randn(1, 3, 224, 224)`，输入名 `input`、输出名 `output1`；`train.py` 验证预处理为 `Resize(256)`、`CenterCrop(224)`、`ToTensor()` 及 ImageNet 归一化。这是代码证据，不是识别质量证据。
- 安全边界：未执行下载的 Python 代码，未加载 pickle；已用 ONNX Runtime Web 解析并执行 ONNX，但这不能替代完整供应链与安全审计。
- 浏览器实测：Chromium/WASM 成功加载模型，输入 `input` 为 `[1,3,224,224]`，输出 `output1` 为 `[1,101]`，值均有限，外部请求为 0；Node 与 Chromium 的对照结果一致。
- 当前状态：**暂停接入**，缺陷已定位到发布文件本身，不是调用方预处理问题。2026-12-23 用最小 protobuf 解析器直接检查 ONNX 结构并逐层探针，结论如下。
- 结构：209 个节点、67 个 initializer、2,323,389 个 float32 参数；链路为 `Conv → Clip(0,6) → … → GlobalAveragePool → Flatten → Gemm → output1`；**全图没有任何 BatchNormalization 节点**，Clip 恒定上下界 `(0, 6)` 共 35 个，与 MobileNetV2 的 ReLU6 位置数量一致。
- 逐层探针（随机归一化输入）：`Clip` 输出标准差从首层 `1.399e-1` 单调衰减到末层 `3.543e-8`，分类头前特征 `1.6e-9`，最终 logits `4.4e-10`；两组不同随机输入的最大输出差仅 `7.2e-11`，即输出与输入几乎无关。
- 权重证据：`classifier.1.weight` 非零（min −0.0449、max 0.0427、L2 3.596），但 `classifier.1.bias` 与 13 个卷积 bias **恰好全为零**；这正是 BatchNorm 以默认参数（γ=1、β=0、均值 0、方差 1）折叠后留下的指纹，归一化被实际消掉，导致逐层衰减。
- 作者同时发布的 `pytorch_model.bin`（19,121,039 bytes，SHA-256 `42cd5d9988f0830588b3be5107197c9b622c9b73426377975c07e8b24e346680`）是训练检查点，结构为 `{epoch, state_dict, best_acc1, optimizer, scheduler}`：`epoch 27`、**`best_acc1 = 76.352478`**（与 README 自报 76.3% 一致）、52 层 BN 带训练后的 `running_mean`/`running_var`、`num_batches_tracked` 约 1,439,420，`classifier.1.bias` 非零。**因此权重本身是训练好的，坏的是导出的 ONNX。**
- 修复尝试（2026-12-23）：按 ONNX 拓扑把检查点的 W 与 BN 统计量折叠回 52 个卷积（形状零失配，BN 缩放系数均值 0.27 至 4.89），并替换分类头权重。结果：logits 恢复正常量级（标准差约 2.7）、内部激活健康（Clip 输出标准差 0.33 至 0.76），但分类头前特征在两张完全不同的图片之间**余弦相似度 0.9991**（两者均为 481 个零值、最大值 6），即输出仍几乎与输入无关。**该折叠修复不可用，未接入任何页面。**
- 与发布 ONNX 的权重差异：首个卷积 `max|onnx_w − ckpt_w| = 1.4525`，分类头权重分布也不同（ONNX std ≈ 0.0100，检查点 std ≈ 0.0227），说明该 ONNX 来自另一个模型状态，无法通过更换预处理或重算归一化救回。
- **重新导出成功（2026-12-23，作者检查点 → 标准 torch.onnx.export）**：在 `.tmp/mnv2-export/venv` 安装 `torch 2.16.0+cpu`、`torchvision 0.29.2+cpu`、`onnxruntime 1.32.0`、`onnx 1.24.0`、`pillow 13.0.0`（仅 `.tmp/`，未进入项目依赖清单）。用 `torchvision.models.mobilenet_v2(num_classes=101)` 以 `strict=True` 加载检查点（键全部匹配，52 层 BatchNorm，2,353,253 参数），`eval()` 后按 opset 17 导出，`onnx.checker` 通过。
- 新产物：`.tmp/mnv2-export/mobilenet_v2_food101_fixed.onnx`，**9,386,828 bytes**（在 25 MiB 内），SHA-256 `4e027088e8e0779308ab3ed8dcb7f3f8d0f50fd4ba665ec670b07beffd6abce5`，输入 `input` `[1,3,224,224]`、输出 `output1` `[1,101]`。
- 一致性：以独立 `deepcopy` 的 eval 模式 torch 模型为参照，8 张图片上 ONNX 与 torch 的最大绝对差 **9.06e-06**，argmax **8/8 一致**。
- 识别结果（Python onnxruntime，预处理为 `Resize(256)` 双线性 + `CenterCrop(224)` + ImageNet 归一化）：**Top-1 7/8、Top-5 8/8**；唯一 Top-1 错判为 beignets → churros（同类油炸点心，且 beignets 仍在 Top-5）。这与作者自报的 76.35% 量级相符，但 8 张不构成整体准确率结论。
- 浏览器实测（Chromium/WASM，孤立页面，外部请求 0、失败请求 0）：**Top-1 7/8、Top-5 8/8**，单张约 **30 至 73 毫秒**。
- 浏览器预处理保真：直接用 canvas `drawImage` 缩放时只有 Top-1 5/8（重采样与 PIL 不同）；改为在 JS 中按 PIL 语义实现确定性双线性（support 1.0、`center=(o+0.5)*scale`、`filterscale=max(scale,1)`，RGBA→RGB 后两趟累加）后，预测与 Python 完全一致，置信度差异在千分位内（如 0.8164 对 0.813、0.9865 对 0.9866）。**页面接入必须使用这个确定性重采样，不能用 canvas 默认缩放。**
- 当前状态：**已接入正式页面**（2026-12-23 20:16）。权重复制为 `models/mobilenet_v2_food101.onnx`，与 `vendor/onnxruntime/` 同源托管；`src/model-adapter.js` 懒加载运行时，失败抛 `MODEL_UNAVAILABLE`，不伪造结果；`src/preprocess.js` 保证与训练一致的确定性预处理；`src/food101.js` 保存 101 类标签与 exact/approximate 映射。仍未推送、未部署，Food-101 数据条款独立存在。
- 许可待确认：模型卡/仓库的 Apache-2.0 标注不能替代 Food-101 数据条款。Food-101 数据卡说明图片来自 Foodspotting，超出 scientific fair use 的使用需与图片所有者协商；公网分发仍需单独确认。

### `mrdbourke/pytorch-deep-learning` FoodVision demos

- 仓库目录：https://github.com/mrdbourke/pytorch-deep-learning/tree/main/demos
- 公开 API 核对：`foodvision_big.zip` 为 35,057,514 bytes，`foodvision_mini.zip` 为 28,977,719 bytes；压缩包说明包含 `model.py`、`app.py`、训练好的 `*.pth`、`requirements.txt` 和示例图片。
- Big 为 Food-101 的 101 类；Mini 为 pizza、steak、sushi 三类。仓库许可证经 GitHub API 核对为 MIT。
- 当前状态：未下载、未接入。适合作为 CPU PyTorch/Gradio 基线，不是浏览器现成模型；需要转换格式并验证预处理。
- 许可待确认：代码许可证不自动解决 Food-101 图片数据及衍生权重的公开展示问题。

## 体积筛选审计与已排除方向

2026-12-23 对 Hugging Face 上 39 个含 ONNX 文件的 food 相关仓库做统一清单核对（按固定提交的 tree API 读取真实字节数），以 25 MiB = 26,214,400 bytes 为界。结论：在体积限制内，没有同时满足「101 类食物识别、许可证明确、预处理可核验」三项条件的权重。

### 体积在限内但不符合需求

- `AlexKoff88/mobilenet_v2_food101`：9,835,830 bytes，Apache-2.0，但输出异常（见上节），暂停。
- `erikyshkin/food-classification-model`：`food_classifier_efficientnet_v6.onnx` 16,600,444 bytes、`food_classifier_mobilenet_v6.onnx` 16,975,407 bytes，但只有 10 个食物类别，且仓库无模型卡与许可证。
- `bohdanartym/food101-efficientnet`：`food101.onnx` 16,524,328 bytes，SHA-256 `25e5a069cc3e56b242bb3f021728d3071a19d5037e03479a89b7fb73c0662f51`，接口为 `input` `[batch,3,224,224]` → `probs` `[batch,101]`，附 `metrics.json` 自报 test_accuracy 0.8482。**但仓库无模型卡、无许可证、无预处理说明，且 `labels.json` 与官方 Food-101 顺序在第 16、17 位互换（`cheesecake` 与 `cheese_plate`）**，标签对应关系无法确认，不纳入可用候选。
- `maia2000/food-classifier-binary-vit`：103,706 bytes，Apache-2.0，但是 healthy/unhealthy 二分类，不是菜品识别。
- `magnusdtd/yolov8-foodseg103`：14,707,923 bytes，Apache-2.0，但为语义分割模型且 README 为空，无标签与预处理说明。
- `NishithP2004/food-detector-yolo11n`（10,938,075 bytes）与 `...-smoke`：目标检测模型，无许可证，模型卡为模板生成。
- `Ahmed-Harib/food-recipe-finder-weights`：`vision/resnet18_int8.onnx` 11,280,755 bytes，但只有 10 个类别，且 `resnet18_fp32.onnx` 依赖 44,706,048 bytes 的外部 `.data` 文件。
- `elifsudayi/food-recipe-finder-models`：`vgg16_int8.onnx` 27,672,997 bytes 超限；`minilm_int8.onnx` 22,840,456 bytes 是文本检索模型，不是图像识别。
- 其余同批仓库为时间序列预测、文本分类或通用视觉模型，与食物照片识别无关。

### 体积超限

- `onnx-community/swin-finetuned-food101-ONNX`：最小可用量化文件 `model_q4f16.onnx` 52,685,075 bytes，超限。
- `devmobx/food-classifier-efficientnet-b3`：49,218,761 bytes，超限。
- `juan1211/pratos-convnext-tiny-food101`：`model_quantized.onnx` 34,278,923 bytes，超限。
- `vikasghodke/quietchip-food-siglip2-onnx`：`siglip2_vision_q4.onnx` 63,267,466 bytes，超限。
- ViT 系（`spolivin/food-vit-tutorial`、`william7642/my_awesome_food_model`、`rjisgreat/allergensafe-vit-food101`、`parsa-hke/vit-base-patch16-224-food101`）：量化文件 87,020,353 至 88,720,129 bytes，超限。
- `NateRunsA-LIST/alist-food-vision-so400m384`：Android ONNX 约 440 MB，超限。

### STMicroelectronics 路线整体排除

- 旧 `STMicroelectronics/stm32ai-modelzoo` GitHub 仓库已弃用，此前可用的 EfficientNetV2 Food-101 ONNX 路径返回 404；ST Edge AI Model Explorer 只提供指标与下载入口，未取得可直接使用的浏览器 ONNX。
- 即使取得文件也仍然不可用：ST 模型采用 SLA0044 许可，第 4 条要求软件「must be used and execute solely and exclusively on or in combination with a processing unit device manufactured by or for STMicroelectronics」，第 5 条禁止以任何受开源条款约束的方式再分发。浏览器推理运行在访问者设备上，不满足该条款。许可全文：https://www.st.com/resource/en/license_agreement/dm00216740.pdf

## 热量估计与营养数据候选

### `AmirrrezaZ/dish2calories`

- 仓库：https://github.com/AmirrrezaZ/dish2calories
- 公开 API 核对：`weights/efficientnet_b0.onnx` 为 16,754,310 bytes，`weights/efficientnet_b0.pth` 为 22,243,046 bytes，另有 `configs/dataset_info.json`。仓库许可证经 API 核对为 MIT。
- README 自述：EfficientNet-B0、75 种食材多标签分类、质量回归、CPU ONNX Runtime；作者自报直接热量 MAE 约 67.66 kcal、质量 MAE 约 28.56 g。这些不是本项目实测。
- 作者明确的限制：封闭的 75 种食材词表、缺少多种非西餐食物、固定食堂拍摄域、单图质量仍是估算，营养值按食材平均值乘估计质量计算。
- 当前状态：未下载、未接入。现有应用为 Python/Streamlit/FastAPI，不是现成浏览器推理；ONNX 文件存在不代表已完成浏览器移植。
- 许可待确认：代码 MIT 不自动等于权重、Nutrition5k 数据和 USDA 数据全部采用同一许可证。

### `FoodCNN/FoodCNN`

- 仓库：https://github.com/FoodCNN/FoodCNN
- 公开 API 核对：`best_finetuned_combined_model.pth` 为 87,568,170 bytes，另含 `predict_nutrition.py`；仓库许可证为 MIT。
- README 自述从单张照片估计重量、热量和宏量营养素；WeightCNN 相对 MAE 约 18.7%，最佳宏量模型约 24%。这些不是本项目实测，也没有看到浏览器实现。
- 当前状态：未下载、未接入、未验证 CPU/浏览器兼容性和日式食物泛化。

### Google `Nutrition5k`（数据集与评估脚本，不是现成模型）

- 官方仓库：https://github.com/google-research-datasets/Nutrition5k
- 官方说明包含约 5,006 个餐盘、侧角视频、俯拍 RGB-D（可用时）、食材质量、总热量和宏量营养素，以及官方训练/测试拆分和评估脚本。
- 官方明确提示数据仅来自美国加州部分食堂，存在 cuisine bias；不能直接代表日式料理或所有真实照片。
- 官方 README 说明数据可共享和改编（包括商用），并要求引用论文；公开使用前仍应核对仓库当前许可证全文和署名要求。
- 当前状态：仅作为评估与数据来源候选，未下载大型数据集，未用于当前 illustrative 数值。

## 日式数据与浏览器原型的限制示例

- `yzh-01/NutriMind-Agent`：https://github.com/yzh-01/NutriMind-Agent 。公开 API 核对到 `backend/data/models/yolo11_food_best.pt`（22,838,227 bytes）；README 自称 UECFOOD-256、YOLO11s、mAP@50 约 72.7%，但说明仅供学习与内部研发，且未检出标准 LICENSE。不得直接当作可公网发布的开源权重。
- `P4ST4S/app_computer_vision`：https://github.com/P4ST4S/app_computer_vision 。公开 API 核对到 `public/models/best.onnx`（54,674,953 bytes）；仓库未检出 LICENSE。其营养计算依赖 mask 比例校准，不能视为可靠实物重量测量。
- UECFoodPix 官方页：https://mm.cs.uec.ac.jp/uecfoodpix/index.html ，明确写明数据集仅限非商业研究用途。学术、非商用和公网可访问是不同问题，仍需确认具体展示与再分发范围。
- `lannguyen0910/food-recognition`：https://github.com/lannguyen0910/food-recognition 。仓库含日式学校午餐、UECFood 等数据说明和 Edamam 营养 API 集成，但开发日志明确记载自定义 checkpoint 已丢失、后续改用 COCO 预训练模型，不能视为可直接使用的日式现成权重。

## 通用运行时与旧模型库注意事项

- Transformers.js：https://github.com/huggingface/transformers.js ，官方说明可通过 ONNX Runtime 在浏览器运行模型，默认 WASM CPU，可按支持情况使用 WebGPU，并提供量化选项。具体模型、量化文件和浏览器后端仍需逐项实测。
- TensorFlow.js MobileNet：https://github.com/tensorflow/tfjs-models ，提供浏览器可用的 ImageNet 预训练 MobileNet，但标签是通用 1000 类，不是日式食物识别或热量估计模型，只能作为通用基线参考。
- 旧 `onnx/models` Model Zoo：https://github.com/onnx/models 。官方说明该库转为历史维护，2025-07-01 起不再提供原 LFS 下载，模型访问已转向 Hugging Face `onnxmodelzoo`；不要依赖旧下载链接。

## 当前 Demo 的数据声明

`data/foods.js` 中的数值仅为 **illustrative（界面演示用）**，不是测量值、权威营养数据或已核验的学术数据。当前页面明确展示这一状态，计算结果也标记为 illustrative。公开学术展示前应替换为可追溯来源，并记录每条数据的许可证、引用格式、食品名称映射和份量假设。
