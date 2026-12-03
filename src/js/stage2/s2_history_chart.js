function updateS2Constraints() {
  state.stage2.constraints.y2Name = document.getElementById("s2Y2NameInput")?.value || "副応答 Y2";
  state.stage2.constraints.y2Limit = parseFloat(document.getElementById("s2Y2LimitInput")?.value) || 100;
  state.stage2.constraints.ngRuleDesc = document.getElementById("s2NgDescInput")?.value || "";
  saveState();
}

function recordIterationSnapshot() {
  const data = state.stage4.dataset || [];
  let rmse = 0;
  let passCount = 0;
  const target = Number(state.stage3.model.y1Target) || 80;
  const tol = Number(state.stage3.model.y1Tol) || 5;
  if (data.length) {
    let sq = 0;
    for (const d of data) {
      const pred = predictY1(Number(d.x1), Number(d.x2), Number(d.x3));
      sq += Math.pow(Number(d.y1) - pred, 2);
      if (!d.isNg && Math.abs(Number(d.y1) - target) <= tol) passCount++;
    }
    rmse = Number(Math.sqrt(sq / data.length).toFixed(2));
  }
  const maxRpn = state.stage3.fmea.reduce((m, f) => Math.max(m, Number(f.rpn) || 0), 0);
  const passRate = data.length ? Math.round((passCount / data.length) * 100) : 0;

  ((snapObj) => { const _histIdx = state.stage2.history.findIndex(h => Number(h.iter) === Number(snapObj.iter)); if (_histIdx >= 0) state.stage2.history[_histIdx] = snapObj; else state.stage2.history.push(snapObj); })({
    iteration: state.meta.iteration,
    rmse,
    maxRpn,
    passRate,
    note: `データ${data.length}件 / FMEA${state.stage3.fmea.length}件`
  });
  saveState();
  renderStage2();
}

function renderHistorySvg() {
  const hist = state.stage2.history || [];
  const box = document.getElementById("s2HistorySvgBox");
  if (!box) return;
  if (!hist.length) {
    box.innerHTML = `<div style="padding:20px;color:var(--muted);border:1px dashed var(--border);border-radius:6px;">履歴データがまだありません。「現在の指標を履歴に記録」で推移を可視化できます。</div>`;
    return;
  }
  const w = 520, h = 195, pad = 34;
  const maxRpn = Math.max(250, ...hist.map(x => x.maxRpn || 0));
  const maxRmse = Math.max(10, ...hist.map(x => x.rmse || 0));
  const xStep = hist.length > 1 ? (w - pad * 2) / (hist.length - 1) : 0;

  const ptsRmse = hist.map((d, i) => `${pad + i * xStep},${h - pad - ((d.rmse / maxRmse) * (h - pad * 2))}`).join(" ");
  const ptsRpn = hist.map((d, i) => `${pad + i * xStep},${h - pad - ((d.maxRpn / maxRpn) * (h - pad * 2))}`).join(" ");
  const ptsPass = hist.map((d, i) => `${pad + i * xStep},${h - pad - ((d.passRate / 100) * (h - pad * 2))}`).join(" ");

  box.innerHTML = `
    <svg class="chart-svg" viewBox="0 0 ${w} ${h}">
      <line x1="${pad}" y1="${h - pad}" x2="${w - pad}" y2="${h - pad}" stroke="#94a3b8" />
      <line x1="${pad}" y1="${pad}" x2="${pad}" y2="${h - pad}" stroke="#94a3b8" />
      <polyline fill="none" stroke="#0f766e" stroke-width="2.2" points="${ptsRmse}" />
      <polyline fill="none" stroke="#dc2626" stroke-width="2.2" points="${ptsRpn}" />
      <polyline fill="none" stroke="#0284c7" stroke-width="2.2" points="${ptsPass}" />
      ${hist.map((d, i) => `<text x="${pad + i * xStep}" y="${h - 14}" font-size="10" text-anchor="middle" fill="#475569">Iter#${d.iteration}</text>`).join("")}
      <text x="${pad}" y="18" font-size="11" font-weight="bold" fill="#0f766e">■ RMSE</text>
      <text x="${pad + 70}" y="18" font-size="11" font-weight="bold" fill="#dc2626">■ 最大RPN</text>
      <text x="${pad + 155}" y="18" font-size="11" font-weight="bold" fill="#0284c7">■ 要求達成率(%)</text>
    </svg>
  `;
}

function renderStage2() {
  const condEl = document.getElementById("s2TheoryCondInput");
  if (condEl && condEl.value !== state.meta.theoryCondition) condEl.value = state.meta.theoryCondition || "";

  const thTbl = document.getElementById("s2TheoryTable");
  if (thTbl) {
    thTbl.innerHTML = `<thead><tr><th>ID</th><th>対象因子</th><th>理論・法則名</th><th>支配式・関係式</th><th>成立範囲</th><th>操作</th></tr></thead><tbody>` +
      (state.stage2.theories.length
        ? state.stage2.theories.map((t, i) => `<tr>
            <td><strong>${escapeHtml(t.id)}</strong></td>
            <td><span class="badge b-info">${escapeHtml(t.featureId || "-")}</span></td>
            <td><strong>${escapeHtml(t.name)}</strong><div style="font-size:11px;color:var(--muted);">${escapeHtml(t.notes)}</div></td>
            <td><code>${escapeHtml(t.formula)}</code></td>
            <td>${escapeHtml(t.validRange)}</td>
            <td><button type="button" class="btn-xs btn-danger" onclick="removeTheoryItem(${i})">削除</button></td>
          </tr>`).join("")
        : `<tr><td colspan="6" style="color:var(--muted);">理論が未登録です。特徴量からひな型を追加するか、AIブリッジで調査してください。</td></tr>`) + `</tbody>`;
  }

  const mode = state.stage2.ftaMode || "function";
  const modeLbl = document.getElementById("s2FtaModeLabel");
  if (modeLbl) modeLbl.textContent = mode === "function" ? "機能FTA（機能起点）" : "事象FTA（事象起点）";
  const btnF = document.getElementById("btnFtaModeFunc");
  const btnE = document.getElementById("btnFtaModeEvent");
  if (btnF) btnF.className = mode === "function" ? "btn-primary" : "";
  if (btnE) btnE.className = mode === "event" ? "btn-primary" : "";

  const ftaBox = document.getElementById("s2FtaContainer");
  if (ftaBox) {
    const html = renderFtaTreeHtml(mode, null, 0);
    ftaBox.innerHTML = html || `<div style="color:var(--muted);font-size:12px;">このモードのFTAノードはまだありません。「FTAひな型生成」または「+ トップノード追加」を押してください。</div>`;
  }

  const y2NameEl = document.getElementById("s2Y2NameInput");
  const y2LimEl = document.getElementById("s2Y2LimitInput");
  const ngDescEl = document.getElementById("s2NgDescInput");
  if (y2NameEl) y2NameEl.value = state.stage2.constraints.y2Name || "";
  if (y2LimEl) y2LimEl.value = state.stage2.constraints.y2Limit ?? 100;
  if (ngDescEl) ngDescEl.value = state.stage2.constraints.ngRuleDesc || "";

  renderHistorySvg();
  const hTbl = document.getElementById("s2HistoryTable");
  if (hTbl) {
    hTbl.innerHTML = `<thead><tr><th>Iter</th><th>RMSE</th><th>最大RPN</th><th>達成率</th><th>メモ</th></tr></thead><tbody>` +
      state.stage2.history.map(h => `<tr><td>#${h.iteration}</td><td>${h.rmse}</td><td>${h.maxRpn}</td><td>${h.passRate}%</td><td>${escapeHtml(h.note)}</td></tr>`).join("") + `</tbody>`;
  }
}
