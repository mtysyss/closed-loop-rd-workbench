function syncStage1Meta() {
  state.meta.domain = document.getElementById("s1DomainInput")?.value || "";
  state.meta.postProcess = document.getElementById("s1PostProcInput")?.value || "";
  saveState();
}

function addReferenceItem() {
  const cat = document.getElementById("s1RefCatInput")?.value || "学術論文";
  const title = (document.getElementById("s1RefTitleInput")?.value || "").trim();
  const url = (document.getElementById("s1RefUrlInput")?.value || "").trim();
  if (!title) return;
  state.stage1.references.push({ id: "REF-" + (state.stage1.references.length + 1), category: cat, title, url });
  document.getElementById("s1RefTitleInput").value = "";
  document.getElementById("s1RefUrlInput").value = "";
  saveState();
  renderStage1();
}

function uploadReferenceFile(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  state.stage1.references.push({ id: "REF-" + (state.stage1.references.length + 1), category: "手持ち資料", title: file.name, url: "" });
  event.target.value = "";
  saveState();
  renderStage1();
}

function removeReferenceItem(idx) {
  state.stage1.references.splice(idx, 1);
  saveState();
  renderStage1();
}

function extractRequirementCandidatesLocal() {
  syncStage1Meta();
  const domain = state.meta.domain || "対象材料";
  const post = state.meta.postProcess || "";
  const topN = clampInt(document.getElementById("s1TopNInput")?.value || 6, 2, 20);

  const pool = [
    { priority: 5, sourceType: "学術論文", title: `${domain}の主物性達成`, metric: "主評価指標 Y1", target: 85, tol: 5, rationale: "構造-物性相関に基づく基本機能要件" },
    { priority: 5, sourceType: "特許公報", title: "後工程プロセス適合性（成形・塗工・硬化窓）", metric: "工程許容ウィンドウ指標", target: 80, tol: 10, rationale: post ? `後工程条件（${post.slice(0, 24)}）での欠陥抑制` : "加工時の不良率低減" },
    { priority: 4, sourceType: "評価規格", title: "機械的耐久性・界面密着性", metric: "剥離・耐傷指数", target: 90, tol: 5, rationale: "実使用・試験規格での破壊モード防止" },
    { priority: 4, sourceType: "学術論文", title: "熱・経時安定性（副反応・劣化抑制）", metric: "熱劣化指標 Y2", target: 70, tol: 15, rationale: "Arrhenius型劣化・副反応の抑制" },
    { priority: 3, sourceType: "特許公報", title: "作業性・流動性（粘度制御）", metric: "プロセス粘度 [mPa・s]", target: 350, tol: 50, rationale: "均一処理および気泡・ムラ防止" },
    { priority: 3, sourceType: "評価規格", title: "環境・安全規制適合（VOC・有害成分低減）", metric: "残存揮発分 [wt%]", target: 1.0, tol: 0.5, rationale: "法規制および作業環境基準の順守" }
  ];
  state.stage1.reqCandidates = pool.slice(0, topN).map((item, i) => ({ id: "CAND-" + (i + 1), ...item }));
  saveState();
  renderStage1();
}

function adoptCandidateRequirement(idx) {
  const c = state.stage1.reqCandidates[idx];
  if (!c) return;
  state.stage1.requirements.push({
    id: "REQ-" + (state.stage1.requirements.length + 1),
    title: c.title, metric: c.metric, target: c.target, tol: c.tol, priority: c.priority
  });
  saveState();
  renderStage1();
}

function addManualRequirement() {
  const title = prompt("要求事項名を入力してください:", "新規要求物性");
  if (!title) return;
  state.stage1.requirements.push({
    id: "REQ-" + (state.stage1.requirements.length + 1),
    title: title.trim(), metric: "評価指標", target: 80, tol: 5, priority: 4
  });
  saveState();
  renderStage1();
}

function removeConfirmedRequirement(idx) {
  state.stage1.requirements.splice(idx, 1);
  saveState();
  renderStage1();
}
