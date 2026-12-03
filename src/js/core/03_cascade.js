function deleteFuncNodeCascade(nodeId) {
  const toDelete = new Set([nodeId]);
  let added = true;
  while (added) {
    added = false;
    for (const n of state.stage1.funcTree) {
      if (n.parentId && toDelete.has(n.parentId) && !toDelete.has(n.id)) { toDelete.add(n.id); added = true; }
    }
  }
  state.stage1.funcTree = state.stage1.funcTree.filter(n => !toDelete.has(n.id));
  saveState();
}

function deleteFtaNodeCascade(nodeId) {
  const toDelete = new Set([nodeId]);
  let added = true;
  while (added) {
    added = false;
    for (const n of state.stage2.ftaNodes) {
      if (n.parentId && toDelete.has(n.parentId) && !toDelete.has(n.id)) { toDelete.add(n.id); added = true; }
    }
  }
  state.stage2.ftaNodes = state.stage2.ftaNodes.filter(n => !toDelete.has(n.id));
  state.stage3.fmea.forEach(fm => { if (toDelete.has(fm.ftaNodeId)) fm.ftaNodeId = ""; });
  saveState();
}

function deleteFeatureCascade(featureId) {
  state.stage1.features = state.stage1.features.filter(f => f.id !== featureId);
  state.stage2.theories.forEach(th => { if (th.featureId === featureId) th.featureId = ""; });
  saveState();
}

/**
 * CSV先行ルート用 Auto-Hydration：
 * Stage 1〜3 が未設定の状態で CSV が取り込まれた際、実測データ列から特徴量範囲とモデル定義を自動バックフィルする
 */
function autoHydrateFromCsv() {
  const ds = state.stage4.dataset || [];
  if (!ds.length) return false;
  const cm = state.stage4.colMap || { x1: "X1", x2: "X2", x3: "X3", y1: "Y1", y2: "Y2" };
  let hydrated = false;

  // 1. Stage 1 特徴量が未定義なら CSV の X1〜X3 から最小値・最大値・中央値を自動生成
  if (!state.stage1.features.length) {
    const keys = [
      { id: "X1", prop: "x1", label: cm.x1 || "制御因子 X1" },
      { id: "X2", prop: "x2", label: cm.x2 || "制御因子 X2" },
      { id: "X3", prop: "x3", label: cm.x3 || "制御因子 X3" }
    ];
    state.stage1.features = keys.map((k, idx) => {
      const vals = ds.map(d => Number(d[k.prop])).filter(v => !Number.isNaN(v));
      const rawMin = vals.length ? Math.min(...vals) : 0;
      const rawMax = vals.length ? Math.max(...vals) : 10;
      const span = Math.max(1e-3, rawMax - rawMin);
      const minV = Number((rawMin - span * 0.1).toFixed(3));
      const maxV = Number((rawMax + span * 0.1).toFixed(3));
      return {
        id: k.id,
        name: k.label,
        unit: "-",
        min: minV,
        max: maxV,
        reqId: "REQ-CSV",
        impact: 5 - Math.min(2, idx),
        controllability: 4,
        cost: 2,
        score: 85 - idx * 5,
        selected: true
      };
    });
    // シミュレータ初期スライダーもデータ中央値に合わせる
    state.stage4.simInputs = {
      x1: Number(((state.stage1.features[0].min + state.stage1.features[0].max) / 2).toFixed(3)),
      x2: Number(((state.stage1.features[1].min + state.stage1.features[1].max) / 2).toFixed(3)),
      x3: Number(((state.stage1.features[2].min + state.stage1.features[2].max) / 2).toFixed(3))
    };
    hydrated = true;
  }

  // 2. Stage 3 モデル目的変数名がデフォルトのままなら CSV 列名とデータ上位値から補完
  if (cm.y1 && cm.y1 !== "Y1" && state.stage3.model.y1Name === "主目的物性 Y1") {
    state.stage3.model.y1Name = cm.y1;
    const yVals = ds.map(d => Number(d.y1)).filter(v => !Number.isNaN(v));
    if (yVals.length) {
      const maxY = Math.max(...yVals);
      state.stage3.model.y1Target = Number(maxY.toFixed(2));
      state.stage3.model.y1Tol = Number((Math.abs(maxY) * 0.05 || 1).toFixed(2));
    }
    hydrated = true;
  }

  if (cm.y2 && cm.y2 !== "Y2" && state.stage2.constraints.y2Name === "副反応・粘度指標 Y2") {
    state.stage2.constraints.y2Name = cm.y2;
    hydrated = true;
  }

  if (!state.meta.domain) {
    state.meta.domain = "CSV実験データ先行解析プロジェクト";
    hydrated = true;
  }

  if (hydrated) saveState();
  return hydrated;
}

/**
 * 理論先行ルート用 Auto-Hydration：
 * Stage 2 で理論式が登録された際、対応する特徴量 X が未登録なら理論式の validRange から自動補完する
 */
function autoHydrateFromTheory(theoryItem) {
  if (!theoryItem) return false;
  let hydrated = false;
  const targetId = (theoryItem.featureId || "X1").trim() || "X1";
  const exists = state.stage1.features.some(f => f.id === targetId);
  if (!exists) {
    const cleanedRange = String(theoryItem.validRange || "").replace(/\b[A-Za-z_]+[0-9]+\b/g, "");
    const nums = cleanedRange.match(/[-+]?[0-9]*\.?[0-9]+/g);
    const minV = nums && nums.length >= 1 ? parseFloat(nums[0]) : 0;
    const maxV = nums && nums.length >= 2 ? parseFloat(nums[1]) : (minV + 100);
    state.stage1.features.push({
      id: targetId,
      name: `${theoryItem.name || "理論因子"} 支配因子`,
      unit: "-",
      min: minV,
      max: maxV,
      reqId: state.stage1.requirements[0]?.id || "REQ-TH",
      impact: 5,
      controllability: 4,
      cost: 2,
      score: 85,
      selected: true
    });
    hydrated = true;
  }
  if (hydrated) {
    saveState();
    if (typeof renderStage1 === "function") renderStage1();
    if (typeof syncAllSmartSections === "function") syncAllSmartSections();
  }
  return hydrated;
}
