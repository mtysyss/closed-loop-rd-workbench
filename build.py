#!/usr/bin/env python3
"""
Closed-Loop R&D Workbench 単一HTMLビルドスクリプト
- src/index.html の {{INCLUDE:相対パス}} プレースホルダを展開し dist/closed-loop-rd-workbench.html を生成
- 企業向け情報漏洩対策として、外部送信コードやローカル絶対パスの混入を静的スキャン
"""
from pathlib import Path
import re
import sys

ROOT_DIR = Path(__file__).resolve().parent
SRC_DIR = ROOT_DIR / "src"
DIST_DIR = ROOT_DIR / "dist"
ENTRY_HTML = SRC_DIR / "index.html"
OUTPUT_HTML = DIST_DIR / "closed-loop-rd-workbench.html"

FORBIDDEN_PATTERNS = [
    (r"\bfetch\s*\(", "外部通信 fetch() の使用は禁止されています"),
    (r"\bXMLHttpRequest\b", "外部通信 XMLHttpRequest の使用は禁止されています"),
    (r"\bnavigator\.sendBeacon\b", "外部通信 sendBeacon の使用は禁止されています"),
    (r"/Users/[a-zA-Z0-9._-]+", "開発者のローカル絶対パス(/Users/...)が含まれています"),
    (r"C:\\\\Users\\\\[a-zA-Z0-9._-]+", "開発者のローカル絶対パス(C:\\Users\\...)が含まれています"),
]


def resolve_includes(text: str, base_dir: Path, depth: int = 0) -> str:
    if depth > 10:
        raise RuntimeError("インクルードの階層が深すぎます（循環参照の可能性があります）。")

    pattern = re.compile(r"\{\{INCLUDE:([^}]+)\}\}")

    def replacer(match: re.Match) -> str:
        rel_path = match.group(1).strip()
        target_path = (base_dir / rel_path).resolve()
        if not str(target_path).startswith(str(SRC_DIR.resolve())):
            raise PermissionError(f"srcディレクトリ外への参照は禁止されています: {rel_path}")
        if not target_path.exists():
            raise FileNotFoundError(f"インクルード対象が見つかりません: {target_path}")
        content = target_path.read_text(encoding="utf-8")
        return resolve_includes(content, target_path.parent, depth + 1)

    return pattern.sub(replacer, text)


def security_audit(html_text: str) -> None:
    errors = []
    for regex, msg in FORBIDDEN_PATTERNS:
        if re.search(regex, html_text):
            errors.append(f"[SECURITY ERROR] {msg} (pattern: {regex})")
    if errors:
        for err in errors:
            print(err, file=sys.stderr)
        raise SystemExit(1)


def verify_bundled_html(html_text: str) -> None:
    import re, subprocess, shutil, tempfile
    scripts = re.findall(r"<script[^>]*>(.*?)</script>", html_text, flags=re.DOTALL | re.IGNORECASE)
    if len(scripts) != 1:
        raise RuntimeError(f"スクリプトタグ数が不正です（検出数={len(scripts)}）。")
    if shutil.which("node"):
        with tempfile.NamedTemporaryFile("w", suffix=".js", encoding="utf-8", delete=True) as tf:
            tf.write(scripts[0])
            tf.flush()
            res = subprocess.run(["node", "--check", tf.name], capture_output=True, text=True)
            if res.returncode != 0:
                raise RuntimeError(f"JavaScript 構文エラー検出:\n{res.stderr}")


def main() -> None:
    if not ENTRY_HTML.exists():
        raise FileNotFoundError(f"エントリーHTMLが見つかりません: {ENTRY_HTML}")

    raw_html = ENTRY_HTML.read_text(encoding="utf-8")
    bundled_html = resolve_includes(raw_html, SRC_DIR)
    security_audit(bundled_html)
    verify_bundled_html(bundled_html)

    DIST_DIR.mkdir(parents=True, exist_ok=True)
    OUTPUT_HTML.write_text(bundled_html, encoding="utf-8", newline="\n")
    print(f"ビルド完了（セキュリティ検証OK）: {OUTPUT_HTML}")


if __name__ == "__main__":
    main()
