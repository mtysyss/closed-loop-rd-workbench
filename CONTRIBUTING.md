# Contributing Guide

Closed-Loop R&D Workbench へのコントリビューションを歓迎します。企業R&D現場での安全性を維持するため、以下の設計原則を遵守してください。

1. **ゼロ・ネットワーク原則の維持**
   - src/ 配下に fetch、XMLHttpRequest、navigator.sendBeacon、外部CDN読み込み等のネットワーク通信コードを追加しないでください。build.py の security_audit() により自動ブロックされます。
2. **HTMLパーサ安全規約**
   - JavaScript 文字列リテラル内に終了スクリプトタグをそのまま記述せず、文字列分割して単一HTML結合時の構文エラーを防止してください。
3. **Project JSON スキーマの後方互換性**
   - src/js/core/01_state.js の状態構造を拡張する際は、createEmptyState() にデフォルト値を持たせ、過去のバージョンで保存した Project JSON を読み込んでもエラーにならない後方互換性を保ってください。
4. **機密情報の混入禁止**
   - デモプリセット（02_presets.js）やサンプルデータには、必ず100%架空または教科書レベルの公知数値のみを使用してください。
