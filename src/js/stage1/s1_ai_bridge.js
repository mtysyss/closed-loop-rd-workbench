function initS1AiBridge() {
  const cfg = AIBridge.loadConfig();
  const sel = document.getElementById("aiProviderSelect");
  const customInput = document.getElementById("aiCustomUrlInput");
  const wrap = document.getElementById("aiCustomUrlWrap");
  if (!sel) return;
  sel.value = cfg.provider || "gemini";
  if (customInput) customInput.value = cfg.customUrl || "";
  if (wrap) wrap.style.display = sel.value === "custom" ? "flex" : "none";
}

function onAiProviderSelectChange() {
  const sel = document.getElementById("aiProviderSelect");
  const customInput = document.getElementById("aiCustomUrlInput");
  const wrap = document.getElementById("aiCustomUrlWrap");
  if (!sel) return;
  if (wrap) wrap.style.display = sel.value === "custom" ? "flex" : "none";
  AIBridge.saveConfig(sel.value, customInput ? customInput.value.trim() : "");
}

async function launchAiRequirementSearch() {
  const domain = (document.getElementById("s1DomainInput")?.value || state.meta.domain || "").trim() || "（一般化した対象製品・材料分野）";
  const postProc = (document.getElementById("s1PostProcInput")?.value || state.meta.postProcess || "").trim() || "特になし";
  const topN = clampInt(document.getElementById("s1TopNInput")?.value || 6, 3, 20);
  const refs = state.stage1.references.map(r => `- [${r.category}] ${r.title}`).join("\n");

  const prompt = [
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
    "【出力形式（CSVまたはMarkdown表）】",
    "優先度(1-5) | 出典区分(学術論文/特許公報/評価規格) | 要求事項名 | 評価指標・単位 | 目標値目安 | 物理化学的根拠・後工程リスク",
    "※社内機密は含めず、公知技術・一般理論の範囲で回答してください。"
  ].filter(Boolean).join("\n");

  const res = await AIBridge.launchPrompt(prompt);
  const fb = document.getElementById("aiBridgeFeedback");
  if (fb) {
    fb.innerHTML = res.copied
      ? `<span class="badge b-ok">コピー完了</span> 調査プロンプトをクリップボードへコピーし、AI画面（${escapeHtml(res.targetUrl)}）を起動しました。Ctrl+V / Cmd+V で貼り付けて実行してください。`
      : `<span class="badge b-warn">手動コピー</span> クリップボード権限が制限されています。コンソールまたは手動で貼り付けてください。`;
  }
}
