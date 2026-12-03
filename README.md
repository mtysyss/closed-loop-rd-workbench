# Closed-Loop R&D Workbench

研究開発（R&D）の立ち上げ期から実験計画・実測還流までを一貫して構造化する、**単一HTML完結・外部通信ゼロ（Zero-Network）**のクローズドループ型R&Dワークベンチです。

サーバー構築やインストールは不要で、配布用の `closed-loop-rd-workbench.html` を手元のWebブラウザで開くだけで動作します。

* 📖 **[ユーザーコンセプトガイド（v0.2.0 / 図解ワークフロー・設計思想）](https://www.pccpmdev.jp/closedlooprdworkbench/v020-20261203.html)**
* 📦 **[Releases（最新版HTMLダウンロード）](https://github.com/mtysyss/closed-loop-rd-workbench/releases)**

---

---

## 主な特徴（v0.2.0）

1. **ゼロ・ネットワーク設計（企業R&D現場対応）**
   - Content Security Policy（`connect-src 'none'`）により外部サーバーへの通信をブラウザレベルで遮断。
   - すべての入力データ・実験CSV・Project JSONはローカル環境（`localStorage` およびローカルファイル）のみで完結します。
   - 先行調査や専用シミュレーター生成時は、プロンプトをクリップボードへコピーして組織アカウントAI（Google Gemini / Microsoft Copilot / ChatGPT Enterprise / 社内AI）を別窓で開く「AIブリッジ方式」を採用しています。
2. **スマート・アコーディオン ＆ モーダル入力UI**
   - 未入力セクションはコンパクトなバーとして折り畳まれ、クリックすると専用入力モーダルが開きます。データ入力済みセクションは自動展開され、一覧性と操作性を両立します。
3. **入り口フリーの自動補完（Auto-Hydration）**
   - **白紙スタート（Stage 1〜6順行）：** 対象分野・要求抽出 → 機能系統図・特徴量自動生成 → 理論・FTA → 実験モデル・FMEA → CSV統合・シミュレータ → 欠損診断・実験計画（DoE）まで順を追って構築可能。
   - **CSV先行ルート（Stage 4直行）：** 手元の実験CSVを取り込むだけで、Stage 1 の特徴量（最小・最大範囲）と Stage 3 のモデル定義を自動バックフィルします。
   - **理論先行ルート（Stage 2直行）：** 先行技術・物理化学理論式を登録するだけで、成立範囲から上流の特徴量を自動補完します。
4. **双方向クローズドループ ＆ 逆引きナビゲーション**
   - Stage 4〜5 の外挿警告やボトルネック診断結果から、該当する Stage 2 の理論・FTA項目へワンクリックで遡及ジャンプできます。
5. **単体シミュレータHTML出力 ＆ 現象特化シミュレータ生成連携**
   - 同定済み回帰モデルを軽量な単一HTMLとして書き出し、ラボやチーム内へ安全に配布可能。
   - Stage 1〜3 の理論・特徴量・NG制約を統合した仕様プロンプトを生成し、組織AIで現象特化型の仮想実験室シミュレーターHTMLを作成できます。

---

## 使い方
1. [Releases](https://github.com/mtysyss/closed-loop-rd-workbench/releases) から最新の `closed-loop-rd-workbench.html` をダウンロードします。
2. ダウンロードした HTML ファイルを Chrome / Edge / Safari などのWebブラウザで直接開きます。
3. 初回起動時は架空のデモデータが読み込まれています。ご自身のテーマで始める場合は、上部ツールバーの **「白紙リセット（空で開始）」** をクリックしてください。
4. 作業内容はブラウザ内に自動保存されるほか、**「Project JSON保存 / 読込」** で任意のフォルダへバックアップ・共有できます（旧バージョン `v0.1.x` で保存した JSON も自動マイグレーション対応）。
5. 詳しい作業フロー（CSV先行ルート・理論先行ルート・逆引きナビゲーション）やAI連携の役割分担については、**[ユーザーコンセプトガイド（v0.2.0）](https://www.pccpmdev.jp/closedlooprdworkbench/v020-20261203.html)** をご参照ください（リポジトリ内の `docs/USER_GUIDE.html` にもソースを同梱しています）。

---

## 開発者向け：ディレクトリ構成とビルド方法

外部フレームワーク（Node.js / npm 等）に依存せず、Python 標準ライブラリのみで単一HTMLへ結合・静的検証を行います。

```text
closed-loop-rd-workbench/
├── build.py                  # モジュール結合・HTML/JS構文検証・CSP/通信禁止監査スクリプト
├── CHANGELOG.md              # バージョン別更新履歴
├── CONTRIBUTING.md           # コントリビューション・設計規約
├── SECURITY.md               # 企業情シス向けセキュリティ仕様書
└── src/
    ├── index.html            # アプリケーション骨格シェル（CSP設定含む）
    ├── styles/               # ベース・コンポーネント・系統図/FTA・アコーディオンCSS
    ├── partials/stage1..6/   # 各ステージ表示領域ごとのHTML断片
    └── js/
        ├── core/             # 状態ストア(マイグレーション)・プリセット・自動補完・数理・AIブリッジ・モーダル
        ├── stage1..6/        # 各ステージのロジック＆描画モジュール
        └── 99_bootstrap.js   # タブ制御・スマートセクション同期・全体レンダリングハブ
```

### ローカルビルド実行

```bash
python3 build.py
```

ビルド時に以下が自動検証され、`dist/closed-loop-rd-workbench.html` が出力されます。
- `<script>` タグの閉じタグ混入チェックおよび JavaScript 構文検証
- `fetch` / `XMLHttpRequest` / `sendBeacon` / 外部 `http(s)` 通信コードの混入ブロック

---

## 更新履歴

詳細な変更履歴は [CHANGELOG.md](CHANGELOG.md) をご覧ください。

## 免責事項・ライセンス

- 本ソフトウェアは [MIT License](LICENSE) の下で無保証（AS IS）で公開されています。
- 同梱のデモプリセットおよびサンプルデータはすべて公知の工学知識・架空の数値で構成されており、特定の企業・組織の非公開情報は一切含まれていません。
- 生成された実験計画やシミュレーション結果の実務適用にあたっては、必ず各組織の安全基準・法規制および実機検証に基づいてご判断ください。