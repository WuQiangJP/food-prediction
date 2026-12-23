# Food Prism（日本語ドキュメント）

ブラウザー内だけで動く、料理写真の認識とカロリー幅の推定デモです。

[デモサイト](https://foodprism.darkdragon.me) · [English documentation](README.md)

---

## できること

1. 料理写真を選ぶ（画像は端末から出ません）
2. Food-101 で学習した MobileNetV2 が、候補となる料理を信頼度つきで最大 5 件返す
3. 料理を確認し、分量（グラム）を入れると、単一の値ではなくカロリーの**幅**が出る
4. 画像のデコード、リサイズ、正規化、推論、カロリー計算はすべて ONNX Runtime Web（WebAssembly）でブラウザー内で実行

サーバー、データベース、画像アップロード、アクセス解析はありません。

## スクリーンショット

ホームページ。既定は英語で、ヘッダーに日本語切り替え、フッターに日本語ドキュメントへのリンクがあります。

![ホームページ](docs/home.png)

認識結果。信頼度つきの候補 5 件、選択中の料理、200 g のカロリー幅。

![認識結果](docs/result.png)

## 何のために作ったか

2026 年・東京での学術課題として、「料理分類器と公的栄養成分表を、サーバーを持たない静的ページとして配布できるか」を確かめる試作です。

「できる」が答えですが、できないことは画面の上で明示します。README の奥に隠しません。

## 仕組み

| 段階 | 実装 |
|---|---|
| 前処理 | 短辺 256 px へ縮小 → 中央 224 px 切り出し → ImageNet の平均・標準偏差で正規化。リサイズは PIL の双一次カーネルを決定的に再実装（support 1.0、`center = (o + 0.5) * scale`、2 パス累積）。Canvas の `drawImage` による拡縮は精度が落ちるため採用していません。 |
| モデル | 101 クラス出力の MobileNetV2 を ONNX に書き出し（9.0 MiB）。入力 `[1, 3, 224, 224]`、出力 `[1, 101]`。 |
| 実行環境 | `onnxruntime-web` 1.31.1（WebAssembly）。`vendor/onnxruntime/` に同梱し、CDN もクロスオリジン取得も使いません。 |
| ラベル対応 | Food-101 の 101 クラスはそれぞれ 1 対 1 で料理データに対応します。認識結果を別の料理にすり替えません。 |
| 栄養値 | 文部科学省「日本食品標準成分表（八訂）増補2023年」を加工して作成。 |
| 幅の算出 | 22 品は成分表の値をそのまま使用、60 品は材料の重み付き推定を ±10% の幅に丸め、19 品は該当データなしとして計算不可にしています。 |

## 信頼度のしきい値

分類器に「リスト外」というクラスは存在しないため、弱い予測は隠さずに明示します。

- Top-1 が **0.40 未満** の場合、候補は表示したまま「低信頼」タグと警告文を付けます。
- しきい値は 16 枚の画像で較正しました。対象内の最低値は 0.46、対象外の最高値は 0.37 です。詳細は [CALIBRATION.md](CALIBRATION.md)。
- これは目安であり、対象内外を確実に判定する分類器ではありません。実際に鶏肉ときのこの煮込み写真が「pad thai」を 0.43 で返し、警告は出ませんでした。

## 認識精度について（引用前に読んでください）

8 枚の写真で Top-1 が 7/8、Top-5 が 8/8。これは**動作確認**であり、ベンチマークでも精度の主張でもありません。複数皿の構図、暗所、クラス別評価は行っていません。

## プライバシー

- 写真は `FileReader` でローカルに読み、ブラウザー内でデコードします。送信しません。
- 通信はページ自身の静的ファイルのみです。
- Cookie、解析タグ、第三者スクリプト、サーバー側処理はありません。

## 技術構成

静的 HTML / CSS / ES モジュール · ONNX Runtime Web（WebAssembly）· MobileNetV2 · Food-101 · Cloudflare Pages（Direct Upload、静的配信のみ）

## ローカルで動かす

```bash
git clone https://github.com/WuQiangJP/food-prediction.git
cd food-prediction
python3 -m http.server 8000
# http://127.0.0.1:8000/ を開く
```

静的ファイルサーバーで十分です。ES モジュールとモデル取得を行うため `file://` では動きません。

## テスト

```bash
npm test        # 38 件：前処理、ラベル対応、栄養データ、i18n キー、モデルアダプター
npm run check   # 全モジュールの構文チェック
```

Node 18 以上が必要です。ブラウザー側の確認は別途 Playwright で実施しました。

## ディレクトリ構成

```
index.html                 1 ページ。既定は英語、日本語に切り替え可能
src/preprocess.js          PIL 互換の決定的な前処理
src/model-adapter.js       遅延読み込みとアイドル時プリフェッチ
src/food101.js             101 ラベル、1 対 1 対応、信頼度しきい値
src/nutrition.js           カロリー幅の計算
data/food101-nutrition.js  出典つきの栄養値 101 件
models/                    MobileNetV2 の ONNX 重み
vendor/onnxruntime/        同梱の WebAssembly ランタイム
tests/                     Node のテスト一式
```

## 出典と表示

- 栄養値：日本食品標準成分表（八訂）増補2023年（文部科学省）を加工して作成
- クラス分類：Food-101（Bossard et al., ECCV 2014）
- モデル重みとライセンス： [NOTICE.md](NOTICE.md) / [SOURCES.md](SOURCES.md)

## ライセンス

本リポジトリのソースコードは MIT License です（[LICENSE](LICENSE) を参照）。

モデル重み（`models/mobilenet_v2_food101.onnx`）、`vendor/onnxruntime/` の WebAssembly ランタイム、Food-101 のクラス分類は MIT の対象外で、それぞれ固有の条件に従います（[NOTICE.md](NOTICE.md)）。

## 関連ドキュメント

- [README.md](README.md) — 英語のドキュメント
- [CALIBRATION.md](CALIBRATION.md) — しきい値の決め方
- [SOURCES.md](SOURCES.md) — ファイルハッシュ、取得元、検証記録
- [NOTICE.md](NOTICE.md) — ライセンスと帰属
