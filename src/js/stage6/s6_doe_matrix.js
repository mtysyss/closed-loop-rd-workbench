function getFeatRange(idx, defMin, defMax) {
  const f = state.stage1.features[idx];
  return f ? { id: f.id, name: f.name, unit: f.unit, min: Number(f.min), max: Number(f.max) } : { id: "X" + (idx + 1), name: "因子" + (idx + 1), unit: "-", min: defMin, max: defMax };
}

function estimateDefectRisk(x1, x2, x3) {
  const y1 = predictY1(x1, x2, x3);
  const y2 = predictY2(x1, x2, x3, y1);
  const isNg = evaluateNgConstraint(x1, x2, x3, y1, y2);
  const unc = estimateUncertainty(x1, x2, x3);
  const maxRpn = state.stage3.fmea.reduce((m, r) => Math.max(m, Number(r.rpn) || 0), 0);
  return Math.min(99, Math.round((isNg ? 65 : 15) + unc.minDist * 40 + (maxRpn / 1000) * 20));
}

function generateExperimentPlan() {
  const n = clampInt(document.getElementById("planCountInput")?.value || 4, 2, 12);
  const wExplore = Math.min(1, Math.max(0, parseFloat(document.getElementById("exploreWeightInput")?.value) || 0.5));
  state.stage6.planCount = n;
  state.stage6.exploreWeight = wExplore;

  const f1 = getFeatRange(0, 0, 20), f2 = getFeatRange(1, 0, 200), f3 = getFeatRange(2, 0, 2);
  const x3Levels = [0.2, 0.5, 0.8].map(p => Number((f3.min + p * (f3.max - f3.min)).toFixed(3)));
  const candidates = [];

  for (let i = 0; i <= 8; i++) {
    for (let j = 0; j <= 8; j++) {
      for (const x3 of x3Levels) {
        const x1 = Number((f1.min + (i / 8) * (f1.max - f1.min)).toFixed(2));
        const x2 = Number((f2.min + (j / 8) * (f2.max - f2.min)).toFixed(2));
        const pred = predictY1(x1, x2, x3);
        const y2 = predictY2(x1, x2, x3, pred);
        const isNg = evaluateNgConstraint(x1, x2, x3, pred, y2);
        const { sigma } = estimateUncertainty(x1, x2, x3);
        const risk = estimateDefectRisk(x1, x2, x3);
        const exploitScore = Math.max(0, 100 - Math.abs(pred - state.stage3.model.y1Target) * 2) * (1 - risk / 130) * (isNg ? 0.25 : 1);
        candidates.push({ x1, x2, x3, pred, sigma, risk, isNg, totalScore: wExplore * sigma * 8 + (1 - wExplore) * exploitScore });
      }
    }
  }
  candidates.sort((a, b) => b.totalScore - a.totalScore);

  const selected = [];
  for (const c of candidates) {
    const d1 = (c.x1 - f1.min) / Math.max(1e-6, f1.max - f1.min);
    const d2 = (c.x2 - f2.min) / Math.max(1e-6, f2.max - f2.min);
    const d3 = (c.x3 - f3.min) / Math.max(1e-6, f3.max - f3.min);
    if (!selected.some(s => Math.hypot(
      (s.x1 - f1.min) / Math.max(1e-6, f1.max - f1.min) - d1,
      (s.x2 - f2.min) / Math.max(1e-6, f2.max - f2.min) - d2,
      (s.x3 - f3.min) / Math.max(1e-6, f3.max - f3.min) - d3
    ) < 0.22)) {
      const purpose = selected.length < Math.round(n * wExplore)
        ? "[A] 欠損領域補完・モデル精度向上"
        : (c.risk >= 45 || c.isNg ? "[B] 後工程故障境界・FMEA検証" : "[C] 要求達成・確認実験");
      selected.push({
        no: "RUN-" + (selected.length + 1),
        purpose, x1: c.x1, x2: c.x2, x3: c.x3,
        predY1: Number(c.pred.toFixed(1)), sigma: c.sigma, risk: c.risk,
        checkFocus: purpose.startsWith("[A]") ? state.stage3.model.y1Name + "実測と不確実性(σ)低減" : (purpose.startsWith("[B]") ? "後工程での故障発生境界・再現性確認" : state.stage3.model.y1Name + "目標達成確認")
      });
    }
    if (selected.length >= n) break;
  }

  state.stage6.items = selected;
  if (!state.stage5.bottlenecks.length) runBottleneckDiagnostics();
  const topBn = state.stage5.bottlenecks.slice(0, 3);

  state.stage6.report = [
    "# 実験検討方針書（Iteration #" + state.meta.iteration + " / 対象: " + (state.meta.domain || "未設定") + "）",
    "## 1. 前提と現在地",
    "- 要求確定状態: " + (state.meta.requirementsConfirmed ? "確定済" : "未確定") + " / 後工程: " + (state.meta.postProcess || "未設定"),
    "- 理論追加条件: " + (state.meta.theoryCondition || "未設定"),
    "- 主目的変数: " + state.stage3.model.y1Name + "（目標: " + state.stage3.model.y1Target + " ± " + state.stage3.model.y1Tol + "） / 累積データ: " + state.stage4.dataset.length + "件",
    "## 2. 優先ボトルネック",
    ...(topBn.length ? topBn.map((b, i) => "- #" + (i + 1) + " [" + b.type + "] " + b.target + ": " + b.detail) : ["- 顕在化ボトルネック未登録"]),
    "## 3. 推奨実験条件リスト",
    ...selected.map(it => "- " + it.no + " " + it.purpose + ": " + f1.name + "=" + it.x1 + f1.unit + ", " + f2.name + "=" + it.x2 + f2.unit + ", " + f3.name + "=" + it.x3 + f3.unit + " ｜ 予測=" + it.predY1 + "(σ=" + it.sigma + ") / リスク=" + it.risk + "% ｜ " + it.checkFocus),
    "## 4. クローズドループ還流手順",
    "- 上記条件で物理実験・後工程評価を実施後、実測値をCSVに記録して Stage 4 へアップロードし、モデル再同定および FMEA RPN 再評価を実施する。"
  ].join("\n");

  saveState();
  renderStage6();
}

function exportPlanCsv() {
  if (!state.stage6.items.length) { alert("先に「実験計画＆検討方針を生成」を実行してください。"); return; }
  const cm = state.stage4.colMap;
  const header = "No,Purpose," + cm.x1 + "," + cm.x2 + "," + cm.x3 + "," + cm.y1 + "," + cm.y2 + "," + cm.ng + ",note";
  const rows = state.stage6.items.map(it => it.no + ',"' + it.purpose + '",' + it.x1 + "," + it.x2 + "," + it.x3 + ",,,," + it.checkFocus);
  const blob = new Blob([[header, ...rows].join("\n")], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "doe_plan_iter" + state.meta.iteration + ".csv";
  a.click();
  URL.revokeObjectURL(a.href);
}
