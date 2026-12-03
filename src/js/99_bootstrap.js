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

function syncAllSmartSections() {
  // Stage 1（4ステップ直列フロー）
  const hasSetup = Boolean(state.meta.domain || state.meta.postProcess);
  const hasPaste = Boolean(state.stage1.references.length || state.stage1.reqCandidates.length);
  const hasFuncOrReq = Boolean(state.stage1.requirements.length || state.stage1.funcTree.length);
  syncSmartSection("sec-s1-setup", hasSetup, state.meta.domain || "条件入力済");
  syncSmartSection("sec-s1-paste", hasPaste, `文献${state.stage1.references.length}件 / 候補${state.stage1.reqCandidates.length}件`);
  syncSmartSection("sec-s1-func", hasFuncOrReq, `採用要求${state.stage1.requirements.length}件 / 機能${state.stage1.funcTree.length}ノード`);
  syncSmartSection("sec-s1-feat", state.stage1.features.length > 0, `${state.stage1.features.filter(f => f.selected).length}/${state.stage1.features.length}因子選択`);

  // Stage 2
  const thCondTxt = document.getElementById("s2TheoryCondSummaryText");
  if (thCondTxt) thCondTxt.textContent = state.meta.theoryCondition || "未設定";
  syncSmartSection("sec-s2-theory", state.stage2.theories.length > 0 || Boolean(state.meta.theoryCondition), `${state.stage2.theories.length}件登録`);
  syncSmartSection("sec-s2-fta", state.stage2.ftaNodes.length > 0, `${state.stage2.ftaNodes.length}ノード`);
  const cTxt = document.getElementById("s2ConstraintSummaryText");
  if (cTxt) cTxt.textContent = `${state.stage2.constraints.y2Name} 上限: ${state.stage2.constraints.y2Limit}`;
  syncSmartSection("sec-s2-hist", state.stage2.history.length > 0 || Boolean(state.stage2.constraints.ngRuleDesc), `履歴${state.stage2.history.length}回`);

  // Stage 3
  const m = state.stage3.model;
  const mTxt = document.getElementById("s3ModelSpecSummaryText");
  if (mTxt) mTxt.textContent = `${m.y1Name} 目標: ${m.y1Target} ± ${m.y1Tol} ${m.unit} (λ=${m.lambda})`;
  syncSmartSection("sec-s3-model", state.stage4.dataset.length > 0 || m.y1Name !== "主目的物性 Y1", `${m.y1Name} (${m.y1Target}±${m.y1Tol})`);
  syncSmartSection("sec-s3-fmea", state.stage3.fmea.length > 0, `${state.stage3.fmea.length}件`);

  // Stage 4
  const hasData = state.stage4.dataset.length > 0;
  syncSmartSection("sec-s4-csv", hasData, `累積${state.stage4.dataset.length}件`);
  syncSmartSection("sec-s4-sim", hasData || state.stage1.features.length > 0, `${m.y1Name} 予測・NG判定`);
  syncSmartSection("sec-s4-parity", hasData, "実測vs予測プロット・HTML出力");

  // Stage 5
  syncSmartSection("sec-s5-map", hasData, "5×5探索空間グリッド");
  syncSmartSection("sec-s5-bn", state.stage5.bottlenecks.length > 0, `${state.stage5.bottlenecks.length}件検出`);

  // Stage 6
  const hasPlan = (state.stage6.items || []).length > 0;
  syncSmartSection("sec-s6-doe", hasPlan, `${(state.stage6.items || []).length}条件生成済`);
  syncSmartSection("sec-s6-rep", Boolean(state.stage6.report), "Markdown方針書");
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
  syncAllSmartSections();
  initResizableScrollBoxes();
}


// 各ステージ単体の renderStageX() がモーダル保存時に呼ばれた場合も、アコーディオン状態と上部サマリーを即時同期する
["renderStage1", "renderStage2", "renderStage3", "renderStage4", "renderStage5", "renderStage6"].forEach(fnName => {
  const orig = window[fnName];
  if (typeof orig === "function" && !orig._wrappedSync) {
    window[fnName] = function(...args) {
      const res = orig.apply(this, args);
      if (typeof syncAllSmartSections === "function") syncAllSmartSections();
      if (typeof updateSummaryBanner === "function") updateSummaryBanner();
      if (typeof initResizableScrollBoxes === "function") initResizableScrollBoxes();
      return res;
    };
    window[fnName]._wrappedSync = true;
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const loaded = loadStateFromStorage();
  if (!loaded && typeof createDemoPresetState === "function") state = createDemoPresetState();
  renderAll();
});
