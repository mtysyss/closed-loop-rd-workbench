const STATE_STORAGE_KEY = "closed_loop_rd_workbench_state_v1";
const CURRENT_SCHEMA_VERSION = "0.2.0";

function createEmptyState() {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    meta: {
      projectName: "新規R&Dプロジェクト",
      domain: "",
      postProcess: "",
      topN: 6,
      requirementsConfirmed: false,
      theoryCondition: "",
      iteration: 1,
      activeStage: 1
    },
    stage1: { references: [], reqCandidates: [], requirements: [], funcTree: [], features: [] },
    stage2: {
      theories: [],
      ftaMode: "function",
      ftaNodes: [],
      constraints: { y2Name: "副反応・粘度指標 Y2", y2Limit: 100, ngRuleDesc: "", tradeoffMemo: "" },
      history: []
    },
    stage3: {
      model: { y1Name: "主目的物性 Y1", unit: "-", y1Target: 80, y1Tol: 5, lambda: 0.1, coeffs: [50, 1.0, 0.1, -2.0, 0.0, 0.0, 0.0] },
      fmea: []
    },
    stage4: {
      dataset: [],
      colMap: { x1: "X1", x2: "X2", x3: "X3", y1: "Y1", y2: "Y2", ng: "NG" },
      simInputs: { x1: 5, x2: 100, x3: 0.5 },
      customSimScope: ""
    },
    stage5: { bottlenecks: [] },
    stage6: { planCount: 4, exploreWeight: 0.5, items: [], report: "" }
  };
}

function migrateState(raw) {
  const base = createEmptyState();
  if (!raw || typeof raw !== "object") return base;

  const next = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    meta: Object.assign({}, base.meta, raw.meta || {}),
    stage1: Object.assign({}, base.stage1, raw.stage1 || {}),
    stage2: Object.assign({}, base.stage2, raw.stage2 || {}, {
      constraints: Object.assign({}, base.stage2.constraints, (raw.stage2 && raw.stage2.constraints) || {})
    }),
    stage3: Object.assign({}, base.stage3, raw.stage3 || {}, {
      model: Object.assign({}, base.stage3.model, (raw.stage3 && raw.stage3.model) || {})
    }),
    stage4: Object.assign({}, base.stage4, raw.stage4 || {}, {
      colMap: Object.assign({}, base.stage4.colMap, (raw.stage4 && raw.stage4.colMap) || {}),
      simInputs: Object.assign({}, base.stage4.simInputs, (raw.stage4 && raw.stage4.simInputs) || {})
    }),
    stage5: Object.assign({}, base.stage5, raw.stage5 || {}),
    stage6: Object.assign({}, base.stage6, raw.stage6 || {})
  };

  // 旧バージョン(v0.1.x)のデータ互換正規化
  if (Array.isArray(next.stage4.dataset)) {
    next.stage4.dataset = next.stage4.dataset.map(d => Object.assign({}, d, {
      isNg: Boolean(d.isNg ?? d.ng),
      ng: Boolean(d.isNg ?? d.ng)
    }));
  }
  if (Array.isArray(next.stage2.ftaNodes)) {
    next.stage2.ftaNodes = next.stage2.ftaNodes.map(n => Object.assign({}, n, {
      childGate: n.childGate || n.gate || "OR"
    }));
  }
  return next;
}

let state = createEmptyState();

function saveState() {
  try { localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}

function loadStateFromStorage() {
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) {
      state = migrateState(JSON.parse(raw));
      return true;
    }
  } catch (e) {}
  return false;
}

function resetToBlank() {
  if (!confirm("現在の入力・モデル・実験データをすべて消去し、白紙状態にリセットしますか？")) return;
  state = createEmptyState();
  saveState();
  if (typeof renderAll === "function") renderAll();
  if (typeof syncAllSmartSections === "function") syncAllSmartSections();
}

function loadDemoPreset() {
  if (typeof createDemoPresetState !== "function") return;
  state = migrateState(createDemoPresetState());
  saveState();
  if (typeof renderAll === "function") renderAll();
  if (typeof syncAllSmartSections === "function") syncAllSmartSections();
}

function exportProjectJson() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `rd_workbench_iter${state.meta.iteration}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function importProjectJson(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      const prevVer = parsed.schemaVersion || "0.1.x";
      state = migrateState(parsed);
      saveState();
      if (typeof renderAll === "function") renderAll();
      if (typeof syncAllSmartSections === "function") syncAllSmartSections();
      alert(`Project JSON（旧スキーマ ${prevVer} → v${CURRENT_SCHEMA_VERSION} 互換変換済）を読み込みました。`);
    } catch (err) { alert("JSONの解析に失敗しました: " + err.message); }
  };
  reader.readAsText(file);
  event.target.value = "";
}
