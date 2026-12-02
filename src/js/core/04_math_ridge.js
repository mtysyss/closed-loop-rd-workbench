function buildDesignRow(x1, x2, x3) {
  return [1, x1, x2, x3, x1 * x1, x2 * x2, x1 * x2];
}

function predictY1(x1, x2, x3) {
  const row = buildDesignRow(x1, x2, x3);
  const c = state.stage3.model.coeffs || [50, 1, 0.1, 1, 0, 0, 0];
  return row.reduce((acc, v, i) => acc + v * (c[i] || 0), 0);
}

function predictY2(x1, x2, x3, y1Pred) {
  return 0.65 * y1Pred + 1.1 * x1 + 0.12 * x2 - 15;
}

function evaluateNgConstraint(x1, x2, x3, y1, y2) {
  const lim = Number(state.stage2.constraints.y2Limit) || 100;
  return y2 > lim;
}

function fitRidgeModel() {
  const data = state.stage4.dataset || [];
  if (data.length < 3) { alert("回帰同定には3件以上のデータが必要です。"); return false; }
  const p = 7;
  const lambda = Math.max(1e-5, Number(state.stage3.model.lambda) || 0.1);
  const XtX = Array.from({ length: p }, () => Array(p).fill(0));
  const Xty = Array(p).fill(0);

  for (const d of data) {
    const row = buildDesignRow(Number(d.x1), Number(d.x2), Number(d.x3));
    const y = Number(d.y1);
    for (let i = 0; i < p; i++) {
      Xty[i] += row[i] * y;
      for (let j = 0; j < p; j++) XtX[i][j] += row[i] * row[j];
    }
  }
  for (let i = 1; i < p; i++) XtX[i][i] += lambda;

  const aug = XtX.map((r, i) => [...r, Xty[i]]);
  for (let i = 0; i < p; i++) {
    let maxRow = i;
    for (let k = i + 1; k < p; k++) if (Math.abs(aug[k][i]) > Math.abs(aug[maxRow][i])) maxRow = k;
    [aug[i], aug[maxRow]] = [aug[maxRow], aug[i]];
    const pivot = aug[i][i] || 1e-8;
    for (let j = i; j <= p; j++) aug[i][j] /= pivot;
    for (let k = 0; k < p; k++) {
      if (k === i) continue;
      const factor = aug[k][i];
      for (let j = i; j <= p; j++) aug[k][j] -= factor * aug[i][j];
    }
  }
  state.stage3.model.coeffs = aug.map(r => Number(r[p].toFixed(6)));
  saveState();
  return true;
}

function estimateUncertainty(x1, x2, x3) {
  const data = state.stage4.dataset || [];
  if (!data.length) return { sigma: 12.0, minDist: 1.0, domainStatus: "未踏・外挿領域" };
  const f = state.stage1.features;
  const r1 = Math.max(1e-6, (f[0]?.max ?? 20) - (f[0]?.min ?? 0));
  const r2 = Math.max(1e-6, (f[1]?.max ?? 200) - (f[1]?.min ?? 0));
  const r3 = Math.max(1e-6, (f[2]?.max ?? 2) - (f[2]?.min ?? 0));

  let minDist = Infinity;
  for (const d of data) {
    const dist = Math.hypot((d.x1 - x1) / r1, (d.x2 - x2) / r2, (d.x3 - x3) / r3);
    if (dist < minDist) minDist = dist;
  }
  const sigma = Number((1.8 + minDist * 14.5).toFixed(2));
  const domainStatus = minDist < 0.15 ? "実績近傍（高信頼）" : (minDist < 0.35 ? "補間領域" : "未踏・外挿領域（要検証）");
  return { sigma, minDist: Number(minDist.toFixed(3)), domainStatus };
}
