function runBottleneckDiagnostics() {
  const list = [];
  (state.stage3.fmea || []).forEach(fm => {
    list.push({ type: "FMEA高リスク", target: "[" + fm.id + "] " + fm.mode, score: Number(fm.rpn) || 0, detail: "S=" + fm.s + ", O=" + fm.o + ", D=" + fm.d + " ｜ 対策: " + (fm.action || "未設定") });
  });
  const tagMap = { data_gap: ["データ欠損/外挿", 145], theory_gap: ["理論未解明ボトルネック", 135], process_limit: ["自社工程/設備限界", 130], eval_limit: ["評価/検出限界", 125] };
  (state.stage2.ftaNodes || []).forEach(n => {
    if (n.tag && tagMap[n.tag]) list.push({ type: tagMap[n.tag][0], target: "[" + n.id + "] " + n.label, score: tagMap[n.tag][1], detail: n.detail || "FTA末端基本事象として特定" });
  });
  const tol = Number(state.stage3.model.y1Tol) || 5;
  (state.stage4.dataset || []).forEach(d => {
    const pred = predictY1(Number(d.x1), Number(d.x2), Number(d.x3));
    const err = Math.abs(Number(d.y1) - pred);
    if (err > tol) list.push({ type: "モデル理論乖離", target: "[" + d.id + "] 実測=" + d.y1 + " vs 予測=" + pred.toFixed(1), score: Math.round(100 + err * 8), detail: "残差 " + err.toFixed(2) + " が許容幅(" + tol + ")を超過" });
  });
  const { cells } = computeGridDensity();
  const emptyCount = cells.filter(c => c.count === 0).length;
  if (emptyCount > 0) list.push({ type: "探索空間データ欠損", target: "25グリッド中 " + emptyCount + " セルが未実験（空白）", score: 90 + emptyCount * 3, detail: "Stage 6の[A]欠損領域補完実験による外挿リスク低減を推奨" });

  list.sort((a, b) => b.score - a.score);
  state.stage5.bottlenecks = list.map((it, idx) => ({ rank: idx + 1, ...it }));
  saveState();
  renderStage5();
}

function renderStage5() {
  if (!state.stage5.bottlenecks.length && (state.stage3.fmea.length || state.stage2.ftaNodes.length || state.stage4.dataset.length)) {
    runBottleneckDiagnostics();
    return;
  }
  renderDensityMapSvg();
  const tbl = document.getElementById("s5BottleneckTable");
  if (tbl) {
    tbl.innerHTML = '<thead><tr><th>順位</th><th>ボトルネック区分</th><th>対象項目</th><th>優先スコア</th><th>診断詳細・推奨アクション</th></tr></thead><tbody>' +
      (state.stage5.bottlenecks.length
        ? state.stage5.bottlenecks.map(b => {
            const cls = b.score >= 150 ? "b-ng" : (b.score >= 120 ? "b-warn" : "b-info");
            return '<tr><td><strong>#' + b.rank + '</strong></td><td><span class="badge ' + cls + '">' + escapeHtml(b.type) + '</span></td><td><strong>' + escapeHtml(b.target) + '</strong></td><td><strong>' + b.score + '</strong></td><td>' + escapeHtml(b.detail) + '</td></tr>';
          }).join("")
        : '<tr><td colspan="5" style="color:var(--muted);">ボトルネック候補はまだ検出されていません。</td></tr>') + '</tbody>';
  }
}
