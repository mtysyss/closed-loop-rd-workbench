function parseAiInvestigationText(rawText) {
  const lines = String(rawText || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  let addedCands = 0;
  let addedRefs = 0;

  for (const line of lines) {
    // Markdownテーブルの区切り行やヘッダ行をスキップ
    if (/^\|?[\s\-:]+\|/.test(line)) continue;
    if (line.includes("要求事項名") && line.includes("優先度")) continue;

    let cols = [];
    if (line.includes("|")) {
      cols = line.replace(/^\||\|$/g, "").split("|").map(c => c.trim());
    } else if (line.includes("\t")) {
      cols = line.split("\t").map(c => c.trim());
    } else if (line.split(",").length >= 4) {
      cols = line.split(",").map(c => c.trim());
    }

    if (cols.length >= 4) {
      const prioMatch = String(cols[0]).match(/[1-5]/);
      const priority = prioMatch ? Number(prioMatch[0]) : 4;
      const sourceType = cols[1] || "AI調査";
      const refTitle = cols.length >= 6 ? cols[2] : "";
      const reqTitle = cols.length >= 6 ? cols[3] : cols[2];
      const metric = cols.length >= 6 ? cols[4] : cols[3];
      const rationale = cols.length >= 6 ? cols[5] : (cols[4] || "");

      if (refTitle && refTitle !== "-" && !state.stage1.references.some(r => r.title === refTitle)) {
        state.stage1.references.push({
          id: "REF-" + (state.stage1.references.length + 1),
          category: sourceType,
          title: refTitle,
          url: ""
        });
        addedRefs++;
      }

      if (reqTitle) {
        const numMatch = String(rationale + " " + metric).match(/([0-9]+(?:\.[0-9]+)?)/);
        const targetVal = numMatch ? parseFloat(numMatch[1]) : 80;
        state.stage1.reqCandidates.push({
          id: "CAND-" + (state.stage1.reqCandidates.length + 1),
          priority,
          sourceType,
          refTitle,
          title: reqTitle,
          metric: metric || "評価指標",
          target: targetVal,
          tol: Number((Math.abs(targetVal) * 0.1 || 5).toFixed(2)),
          rationale
        });
        addedCands++;
      }
    } else if (/^[-*・0-9.\)]+\s+/.test(line)) {
      // 箇条書き行のフォールバック取り込み
      const clean = line.replace(/^[-*・0-9.\)]+\s+/, "").trim();
      if (clean.length >= 3) {
        state.stage1.reqCandidates.push({
          id: "CAND-" + (state.stage1.reqCandidates.length + 1),
          priority: 4,
          sourceType: "AI調査メモ",
          refTitle: "",
          title: clean,
          metric: "評価指標",
          target: 80,
          tol: 5,
          rationale: "AI回答箇条書きより抽出"
        });
        addedCands++;
      }
    }
  }
  return { addedCands, addedRefs };
}

function addReferenceItem() {
  const cat = document.getElementById("s1RefCatInput")?.value || "学術論文";
  const title = (document.getElementById("s1RefTitleInput")?.value || "").trim();
  const url = (document.getElementById("s1RefUrlInput")?.value || "").trim();
  if (!title) return;
  state.stage1.references.push({ id: "REF-" + (state.stage1.references.length + 1), category: cat, title, url });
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

function adoptCandidateRequirement(idx) {
  const c = state.stage1.reqCandidates[idx];
  if (!c) return;
  if (!state.stage1.requirements.some(r => r.title === c.title)) {
    state.stage1.requirements.push({
      id: "REQ-" + (state.stage1.requirements.length + 1),
      title: c.title,
      metric: c.metric,
      target: c.target,
      tol: c.tol,
      priority: c.priority
    });
  }
  c.adopted = true;
  saveState();
  renderStage1();
}

function removeConfirmedRequirement(idx) {
  state.stage1.requirements.splice(idx, 1);
  saveState();
  renderStage1();
}
