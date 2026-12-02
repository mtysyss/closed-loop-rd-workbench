function copyPlanReport() {
  const txt = document.getElementById("planReportBox")?.textContent || "";
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(txt).then(() => alert("実験検討方針書をコピーしました。"));
  }
}

function renderStage6() {
  const cntEl = document.getElementById("planCountInput");
  const wEl = document.getElementById("exploreWeightInput");
  const wLbl = document.getElementById("exploreWeightLabel");
  if (cntEl) cntEl.value = state.stage6.planCount || 4;
  if (wEl) wEl.value = state.stage6.exploreWeight ?? 0.5;
  if (wLbl) wLbl.textContent = Number(state.stage6.exploreWeight ?? 0.5).toFixed(2);

  const f1 = getFeatRange(0, 0, 20), f2 = getFeatRange(1, 0, 200), f3 = getFeatRange(2, 0, 2);
  const tbl = document.getElementById("planTable");
  if (tbl) {
    tbl.innerHTML = '<thead><tr><th>No.</th><th>実験目的区分</th><th>' + escapeHtml(f1.name) + '</th><th>' + escapeHtml(f2.name) + '</th><th>' + escapeHtml(f3.name) + '</th><th>予測Y1 (σ)</th><th>故障リスク</th><th>検証ポイント</th></tr></thead><tbody>' +
      (state.stage6.items && state.stage6.items.length
        ? state.stage6.items.map(it => {
            const cls = it.purpose.startsWith("[A]") ? "b-info" : (it.purpose.startsWith("[B]") ? "b-warn" : "b-ok");
            return '<tr><td><strong>' + escapeHtml(it.no) + '</strong></td><td><span class="badge ' + cls + '">' + escapeHtml(it.purpose) + '</span></td><td>' + it.x1 + ' ' + escapeHtml(f1.unit) + '</td><td>' + it.x2 + ' ' + escapeHtml(f2.unit) + '</td><td>' + it.x3 + ' ' + escapeHtml(f3.unit) + '</td><td>' + it.predY1 + ' (' + it.sigma + ')</td><td>' + it.risk + '%</td><td>' + escapeHtml(it.checkFocus) + '</td></tr>';
          }).join("")
        : '<tr><td colspan="8" style="color:var(--muted);">まだ実験計画が生成されていません。「実験計画＆検討方針を生成」を押してください。</td></tr>') + '</tbody>';
  }

  const rBox = document.getElementById("planReportBox");
  if (rBox) rBox.textContent = state.stage6.report || "「実験計画＆検討方針を生成」を押すと、ここにレビュー用の実験検討方針書が生成されます。";
}
