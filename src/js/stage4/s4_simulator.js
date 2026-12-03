function onSimSliderChange(key, val) {
  const num = parseFloat(val);
  if (Number.isNaN(num)) return;
  state.stage4.simInputs[key] = num;
  saveState();
  updateSimulatorOutputsOnly();
  if (typeof renderParityChartSvg === "function") renderParityChartSvg();
}

function exportCurrentSimCondition(fmt) {
  const inp = state.stage4.simInputs;
  const y1 = predictY1(inp.x1, inp.x2, inp.x3);
  const y2 = predictY2(inp.x1, inp.x2, inp.x3, y1);
  const unc = estimateUncertainty(inp.x1, inp.x2, inp.x3);
  if (fmt === "csv") {
    const csv = "X1,X2,X3,Pred_Y1,Sigma_95CI,Pred_Y2,Domain\n" + inp.x1 + "," + inp.x2 + "," + inp.x3 + "," + y1.toFixed(2) + "," + (unc.sigma * 1.96).toFixed(2) + "," + y2.toFixed(2) + "," + unc.domainStatus;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sim_condition.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  } else {
    const obj = { inputs: inp, predY1: Number(y1.toFixed(2)), ci95: Number((unc.sigma * 1.96).toFixed(2)), predY2: Number(y2.toFixed(2)), domain: unc.domainStatus };
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sim_condition.json";
    a.click();
    URL.revokeObjectURL(a.href);
  }
}

function updateSimulatorOutputsOnly() {
  const f = state.stage1.features;
  const f1 = f[0] || { id: "X1", name: "因子1", unit: "-", min: 0, max: 30 };
  const f2 = f[1] || { id: "X2", name: "因子2", unit: "-", min: 80, max: 200 };
  const f3 = f[2] || { id: "X3", name: "因子3", unit: "-", min: 0, max: 2 };
  const inp = state.stage4.simInputs;

  ["x1", "x2", "x3"].forEach((k, idx) => {
    const meta = [f1, f2, f3][idx];
    const v = Number(inp[k] ?? ((meta.min + meta.max) / 2));
    const rng = document.getElementById("simRange_" + k);
    const num = document.getElementById("simNum_" + k);
    if (rng && document.activeElement !== rng) rng.value = v;
    if (num && document.activeElement !== num) num.value = Number(v.toFixed(2));
  });

  const x1 = Number(inp.x1 ?? f1.min), x2 = Number(inp.x2 ?? f2.min), x3 = Number(inp.x3 ?? f3.min);
  const y1 = predictY1(x1, x2, x3);
  const y2 = predictY2(x1, x2, x3, y1);
  const unc = estimateUncertainty(x1, x2, x3);
  const ci95 = (unc.sigma * 1.96).toFixed(1);
  const target = Number(state.stage3.model.y1Target) || 80;
  const tol = Number(state.stage3.model.y1Tol) || 5;
  const inSpec = Math.abs(y1 - target) <= tol;
  const isNg = evaluateNgConstraint(x1, x2, x3, y1, y2);
  const maxRpn = state.stage3.fmea.reduce((m, r) => Math.max(m, Number(r.rpn) || 0), 0);
  const riskPct = Math.min(99, Math.round((isNg ? 65 : 15) + unc.minDist * 40 + (maxRpn / 1000) * 20));

  const kpiBody = document.getElementById("s4SimKpiBody");
  if (kpiBody) {
    kpiBody.innerHTML =
      "<tr><td><strong>予測 " + escapeHtml(state.stage3.model.y1Name) + "</strong></td><td><strong>" + y1.toFixed(2) + " ± " + ci95 + " " + escapeHtml(state.stage3.model.unit) + "</strong> <span class=\"badge " + (inSpec ? "b-ok" : "b-warn") + "\">" + (inSpec ? "目標範囲内" : "目標外") + "</span></td></tr>" +
      "<tr><td><strong>副応答 " + escapeHtml(state.stage2.constraints.y2Name) + "</strong></td><td>" + y2.toFixed(1) + "（上限: " + state.stage2.constraints.y2Limit + "） <span class=\"badge " + (isNg ? "b-ng" : "b-ok") + "\">" + (isNg ? "NG制約超過" : "許容内") + "</span></td></tr>" +
      "<tr><td><strong>探索空間領域判定</strong></td><td><span class=\"badge " + (unc.minDist >= 0.35 ? "b-ng" : (unc.minDist >= 0.15 ? "b-warn" : "b-ok")) + "\">" + unc.domainStatus + "</span>（最近傍距離: " + unc.minDist + "）</td></tr>" +
      "<tr><td><strong>後工程・FMEA故障リスク指数</strong></td><td><strong>" + riskPct + "%</strong> <span class=\"badge " + (riskPct >= 60 ? "b-ng" : (riskPct >= 35 ? "b-warn" : "b-ok")) + "\">" + (riskPct >= 60 ? "高リスク" : (riskPct >= 35 ? "中リスク" : "低リスク")) + "</span></td></tr>";
  }

  const warnBox = document.getElementById("s4SimWarningBox");
  if (warnBox) {
    const msgs = [];
    if (unc.minDist >= 0.35) msgs.push("<div class=\"badge b-warn\" style=\"display:block;margin-bottom:4px;\">⚠ 外挿警告 <a href=\"javascript:void(0)\" onclick=\"jumpToUpstreamReview(2, '')\" style=\"margin-left:8px;font-size:12px;text-decoration:underline;\">[理論の適用限界・FTAを点検 ↗]</a>：既存データから離れた未踏領域です（±95%CI拡大）。確認実験を推奨します。</div>");
    if (isNg) msgs.push("<div class=\"badge b-ng\" style=\"display:block;margin-bottom:4px;\">🚨 NG制約警告：" + escapeHtml(state.stage2.constraints.y2Name) + " が許容上限を超過し、後工程不良（クラック/失活等）の恐れがあります。</div>");
    warnBox.innerHTML = msgs.join("") || "<div class=\"badge b-ok\" style=\"display:block;\">✓ 許容プロセスウィンドウ内の安定条件です。</div>";
  }
}

function renderSimulatorPanel() {
  const f = state.stage1.features;
  const f1 = f[0] || { id: "X1", name: "因子1", unit: "-", min: 0, max: 30 };
  const f2 = f[1] || { id: "X2", name: "因子2", unit: "-", min: 80, max: 200 };
  const f3 = f[2] || { id: "X3", name: "因子3", unit: "-", min: 0, max: 2 };
  const inp = state.stage4.simInputs;

  const sliders = [
    { key: "x1", meta: f1, step: (f1.max - f1.min) / 100 || 0.1 },
    { key: "x2", meta: f2, step: (f2.max - f2.min) / 100 || 0.5 },
    { key: "x3", meta: f3, step: (f3.max - f3.min) / 100 || 0.05 }
  ];
  const sBox = document.getElementById("s4SliderContainer");
  if (sBox) {
    sBox.innerHTML = sliders.map(sl => {
      const val = Number(inp[sl.key] ?? ((sl.meta.min + sl.meta.max) / 2));
      return "<div style=\"margin-bottom:10px;\">" +
        "<div style=\"display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:600;margin-bottom:3px;\">" +
          "<span>" + escapeHtml(sl.meta.id) + ": " + escapeHtml(sl.meta.name) + "</span>" +
          "<span style=\"display:flex;align-items:center;gap:4px;\">" +
            "<input type=\"number\" id=\"simNum_" + sl.key + "\" min=\"" + sl.meta.min + "\" max=\"" + sl.meta.max + "\" step=\"" + sl.step + "\" value=\"" + val.toFixed(2) + "\" style=\"width:74px;text-align:right;\" oninput=\"onSimSliderChange('" + sl.key + "', this.value)\" />" +
            "<span style=\"color:var(--primary);\">" + escapeHtml(sl.meta.unit) + "</span>" +
          "</span>" +
        "</div>" +
        "<input type=\"range\" id=\"simRange_" + sl.key + "\" min=\"" + sl.meta.min + "\" max=\"" + sl.meta.max + "\" step=\"" + sl.step + "\" value=\"" + val + "\" style=\"width:100%;cursor:pointer;\" oninput=\"onSimSliderChange('" + sl.key + "', this.value)\" />" +
      "</div>";
    }).join("");
  }
  updateSimulatorOutputsOnly();
}
