function switchStage(stageNum) {
  state.meta.activeStage = stageNum;
  document.querySelectorAll(".stage-tab").forEach(btn => btn.classList.toggle("active", Number(btn.dataset.stage) === stageNum));
  document.querySelectorAll(".stage-panel").forEach(panel => panel.classList.toggle("active", Number(panel.dataset.stage) === stageNum));
  saveState();
}

function updateSummaryBanner() {
  const el = document.getElementById("globalStatusSummary");
  if (!el) return;
  el.textContent = `Iteration #${state.meta.iteration} ｜ 要求: ${state.stage1.requirements.length}件 ｜ 機能: ${state.stage1.funcTree.length}件 ｜ 特徴量: ${state.stage1.features.length}件 ｜ データ: ${state.stage4.dataset.length}件`;
}

function renderAll() {
  switchStage(state.meta.activeStage || 1);
  updateSummaryBanner();
  if (typeof renderStage1 === "function") renderStage1();
  if (typeof renderStage2 === "function") renderStage2();
  if (typeof renderStage3 === "function") renderStage3();
  if (typeof renderStage4 === "function") renderStage4();
  if (typeof renderStage5 === "function") renderStage5();
  if (typeof renderStage6 === "function") renderStage6();
  initResizableScrollBoxes();
}

document.addEventListener("DOMContentLoaded", () => {
  const loaded = loadStateFromStorage();
  if (!loaded && typeof createDemoPresetState === "function") state = createDemoPresetState();
  renderAll();
});
