# Changelog

All notable changes to **Closed-Loop R&D Workbench** will be documented in this file.

## [0.2.0] - 2026-12-03

### Added
- **スマート・アコーディオン ＆ モーダル入力UI (`04_accordion_modal.css`, `07_modal_accordion.js`)**: 未入力セクションをコンパクトバーとして折り畳み、クリックで専用入力モーダルを起動する段階的開示UIを全6ステージに導入。
- **入り口フリー自動補完パイプライン (`autoHydrateFromCsv`, `autoHydrateFromTheory`)**: Stage 1 が未入力の状態でも、Stage 4 での実験CSV取込や Stage 2 での理論式登録から上流の特徴量・範囲を自動逆生成する機能を追加。
- **Project JSON スキーマ・マイグレーション (`migrateState`)**: `v0.1.0` / `v0.1.1` で保存された Project JSON を読み込んだ際に欠損フィールドやデータ形式を自動補完する後方互換機能を追加。
- **逆引きナビゲーション (`jumpToUpstreamReview`)**: Stage 4 の外挿警告バナーおよび Stage 5 のボトルネック優先度ランキングから、該当する Stage 2 の理論・FTA項目へ直接ジャンプ・ハイライトする遡及リンクを追加。
- **ビルド時 HTML/JS 構文静的検証 (`verify_bundled_html`)**: `build.py` に `<script>` タグ数検査と `node --check` によるバンドル後JSの自動構文検証を組み込み。

### Fixed
- Stage 2 における FTA ひな型自動生成の重複登録および同一イテレーション履歴の重複増殖を防止。
- 理論式の成立範囲文字列（例: `X1: 5 〜 20`）から特徴量範囲を自動抽出する際、変数接頭辞（`X1`, `X2` 等）の数字を誤認しないようパーサを修正。
- Stage 4 `[S4-3]` の現象特化型シミュレーターHTML生成ランチャー（組織AI連携UI）をスマート・アコーディオン構成へ統合。

---

## [0.1.1] - 2026-12-02

### Added
- **Stage 4 現象特化型シミュレーター生成プロンプト連携**: Stage 1〜3 で定義した特徴量・物理化学理論式・FMEA/NG制約を統合し、組織AIで単一HTMLシミュレーターを生成させるプロンプト作成・起動機能を追加。

### Fixed
- Stage 4 出力セクションにおける専用シミュレーター起動導線のレイアウトと表示を修正。

---

## [0.1.0] - 2026-12-01

### Added
- 初回オープンソース公開（MIT License）。
- 単一HTML完結・Zero-Network（CSP `connect-src 'none'`）アーキテクチャと `build.py` による静的セキュリティ監査を実装。
- Stage 1（要求抽出・機能系統図・特徴量選定）、Stage 2（理論収集・デュアルFTA・トレードオフ/NG制約）、Stage 3（リッジ回帰モデル・FTA連携FMEA）、Stage 4（CSV列マッピング・リアルタイムシミュレータ・パリティ図・単体配布HTML出力）、Stage 5（5×5格子密度マップ・ボトルネックランキング）、Stage 6（DoE実験計画マトリクス・Markdown方針書出力・実測CSV還流）の全6ステージ閉ループを実装。