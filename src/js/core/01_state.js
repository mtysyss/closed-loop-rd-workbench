const STATE_STORAGE_KEY = "closed_loop_rd_workbench_state_v1";

function createEmptyState() {
  return {
    schemaVersion: "1.0.0",
    meta: { projectName: "新規R&Dプロジェクト", domain: "", postProcess: "", requirementsConfirmed: false, theoryCondition: "", iteration: 1, activeStage: 1 },
    stage1: { references: [], reqCandidates: [], requirements: [], funcTree: [], features: [] },
    stage2: { theories: [], ftaMode: "function", ftaNodes: [], constraints: { y2Name: "副反応・粘度指標 Y2", y2Limit: 100, ngRuleDesc: "" }, history: [] },
    stage3: { model: { y1Name: "主目的物性 Y1", unit: "-", y1Target: 80, y1Tol: 5, lambda: 0.1, coeffs: [50, 1.0, 0.1, -2.0, 0.0, 0.0, 0.0] }, fmea: [] },
    stage4: { dataset: [], colMap: { x1: "X1", x2: "X2", x3: "X3", y1: "Y1", y2: "Y2", ng: "NG" }, simInputs: { x1: 5, x2: 100, x3: 0.5 } },
    stage5: { bottlenecks: [] },
    stage6: { planCount: 4, exploreWeight: 0.5, items: [], report: "" }
  };
}

let state = createEmptyState();

function saveState() {
  try { localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
}

function loadStateFromStorage() {
  try {
    const raw = localStorage.getItem(STATE_STORAGE_KEY);
    if (raw) { state = Object.assign(createEmptyState(), JSON.parse(raw)); return true; }
  } catch (e) {}
  return false;
}

function resetToBlank() {
  if (!confirm("現在の入力・モデル・実験データをすべて消去し、白紙状態にリセットしますか？")) return;
  state = createEmptyState();
  saveState();
  if (typeof renderAll === "function") renderAll();
}

function loadDemoPreset() {
  if (typeof createDemoPresetState !== "function") return;
  state = createDemoPresetState();
  saveState();
  if (typeof renderAll === "function") renderAll();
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
      state = Object.assign(createEmptyState(), JSON.parse(e.target.result));
      saveState();
      if (typeof renderAll === "function") renderAll();
      alert("Project JSONを読み込みました。");
    } catch (err) { alert("JSONの解析に失敗しました: " + err.message); }
  };
  reader.readAsText(file);
  event.target.value = "";
}
