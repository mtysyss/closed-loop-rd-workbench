let lastGeneratedS1Prompt = "";

function initS1AiBridge() {
  const cfg = AIBridge.loadConfig();
  const lbl = document.getElementById("s1AiProviderLabel");
  if (lbl) lbl.textContent = AIBridge.PROVIDERS[cfg.provider]?.label || cfg.provider || "Google Gemini";
  const topLbl = document.getElementById("s1TopNLabel");
  if (topLbl) topLbl.textContent = state.meta.topN || 6;
}

function buildS1RequirementPrompt(overrideData = {}) {
  const domain = (overrideData.domain !== undefined ? overrideData.domain : (state.meta.domain || "")).trim() || "（未入力：対象製品・材料分野）";
  const postProc = (overrideData.postProcess !== undefined ? overrideData.postProcess : (state.meta.postProcess || "")).trim() || "特になし";
  const topN = clampInt(overrideData.topN !== undefined ? overrideData.topN : (state.meta.topN || 6), 2, 20);
  const refs = (state.stage1.references || []).map(r => `- [${r.category}] ${r.title}`).join("\n");

  return [
    "あなたは化学工学・材料開発・品質工学（QFD/FMEA）の専門家です。",
    `以下の対象テーマについて、公知の学術論文・特許公報・評価規格（JIS/ISO等）に基づき、優先度が高い要求事項（目的変数 Y）を上位 ${topN} 件抽出してください。`,
    "",
    "【対象製品・技術分野（一般化名称）】",
    domain,
    "",
    "【後工程・使用条件・制約メモ】",
    postProc,
    refs ? ("\n【参考手持ち文献】\n" + refs) : "",
    "",
    "【出力形式（Markdown表）】",
    "ワークベンチへそのまま貼り付けて取り込むため、必ず以下の6列のMarkdown表形式で出力してください。",
    "| 優先度(1-5) | 出典区分(学術論文/特許公報/評価規格) | 代表的な文献・規格・公報例 | 要求事項名 | 評価指標・単位 | 目標値目安・根拠 |",
    "|---|---|---|---|---|---|",
    "",
    "※社内機密は含めず、公知技術・一般理論の範囲で回答してください。"
  ].filter(Boolean).join("\n");
}

function copyLastS1PromptAgain() {
  const text = lastGeneratedS1Prompt || buildS1RequirementPrompt();
  AIBridge.copyTextSync(text);
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
  }
  alert("調査プロンプト（対象分野・後工程条件を含む）をクリップボードに再コピーしました。");
}

async function launchAiRequirementSearch(overrideData = {}) {
  const prompt = buildS1RequirementPrompt(overrideData);
  lastGeneratedS1Prompt = prompt;
  const res = await AIBridge.launchPrompt(prompt);
  const fb = document.getElementById("aiBridgeFeedback");
  if (fb) {
    fb.innerHTML = `
      <div style="margin-top:6px;padding:8px;background:#fff;border:1px solid #cbd5e1;border-radius:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <span><span class="badge ${res.copied ? "b-ok" : "b-warn"}">${res.copied ? "コピー完了" : "手動コピー可"}</span> AI画面（${escapeHtml(res.targetUrl)}）を起動しました。AI画面で <strong>Cmd+V / Ctrl+V</strong> してください。</span>
          <button type="button" class="btn-xs" onclick="copyLastS1PromptAgain()">プロンプトを再コピー</button>
        </div>
        <textarea readonly rows="4" style="width:100%;font-size:11px;background:#f8fafc;color:#334155;" onclick="this.select()">${escapeHtml(prompt)}</textarea>
      </div>
    `;
  }
}
