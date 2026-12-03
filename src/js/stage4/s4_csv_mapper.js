function saveS4ColMap() {
  state.stage4.colMap = {
    x1: (document.getElementById("mapColX1")?.value || "X1").trim(),
    x2: (document.getElementById("mapColX2")?.value || "X2").trim(),
    x3: (document.getElementById("mapColX3")?.value || "X3").trim(),
    y1: (document.getElementById("mapColY1")?.value || "Y1").trim(),
    y2: (document.getElementById("mapColY2")?.value || "Y2").trim(),
    ng: (document.getElementById("mapColNg")?.value || "NG").trim()
  };
  saveState();
}

function downloadSampleCsvTemplate() {
  const m = state.stage4.colMap;
  const f = state.stage1.features;
  const v1 = Number(((f[0]?.min ?? 5) + (f[0]?.max ?? 25)) / 2).toFixed(2);
  const v2 = Number(((f[1]?.min ?? 110) + (f[1]?.max ?? 170)) / 2).toFixed(1);
  const v3 = Number(((f[2]?.min ?? 0.1) + (f[2]?.max ?? 1.5)) / 2).toFixed(2);
  const csv = [
    `${m.x1},${m.x2},${m.x3},${m.y1},${m.y2},${m.ng},note`,
    `${v1},${v2},${v3},${state.stage3.model.y1Target},68,0,追加ラボ実験1`,
    `${(Number(v1) * 1.15).toFixed(2)},${(Number(v2) + 10).toFixed(1)},${v3},${Number(state.stage3.model.y1Target) + 4},105,1,高温側境界確認`
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "sample_rd_experiment.csv";
  a.click();
  URL.revokeObjectURL(a.href);
}

function handleStage4CsvUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  saveS4ColMap();
  const reader = new FileReader();
  reader.onload = (e) => {
    const lines = String(e.target.result || "").split(/\r?\n/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2) { alert("CSVにデータ行がありません。"); return; }
    const headers = lines[0].split(",").map(h => h.trim());
    const cm = state.stage4.colMap;
    const idxX1 = headers.indexOf(cm.x1);
    const idxX2 = headers.indexOf(cm.x2);
    const idxX3 = headers.indexOf(cm.x3);
    const idxY1 = headers.indexOf(cm.y1);
    const idxY2 = headers.indexOf(cm.y2);
    const idxNg = headers.indexOf(cm.ng);
    const idxNote = headers.indexOf("note");

    if (idxX1 < 0 || idxX2 < 0 || idxY1 < 0) {
      alert(`指定された列名（${cm.x1}, ${cm.x2}, ${cm.y1}）がCSVヘッダに見つかりません。列マッピングを確認してください。`);
      return;
    }
    let added = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(",").map(c => c.trim());
      const x1 = parseFloat(cols[idxX1]);
      const x2 = parseFloat(cols[idxX2]);
      const x3 = idxX3 >= 0 ? (parseFloat(cols[idxX3]) || 0) : 0;
      const y1 = parseFloat(cols[idxY1]);
      if (Number.isNaN(x1) || Number.isNaN(x2) || Number.isNaN(y1)) continue;
      const y2 = idxY2 >= 0 ? (parseFloat(cols[idxY2]) || predictY2(x1, x2, x3, y1)) : predictY2(x1, x2, x3, y1);
      const ngRaw = idxNg >= 0 ? cols[idxNg] : "0";
      const isNg = ngRaw === "1" || ngRaw.toLowerCase() === "true" || ngRaw.toUpperCase() === "NG" || evaluateNgConstraint(x1, x2, x3, y1, y2);
      state.stage4.dataset.push({
        id: "EXP-" + String(state.stage4.dataset.length + 1).padStart(2, "0"),
        source: "internal",
        x1, x2, x3, y1, y2: Number(y2.toFixed(1)),
        isNg,
        note: idxNote >= 0 ? (cols[idxNote] || file.name) : file.name
      });
      added++;
    }
    if (added > 0) {
      const wasHydrated = typeof autoHydrateFromCsv === 'function' ? autoHydrateFromCsv() : false;
      state.meta.iteration += 1;
      fitRidgeModel();
      recordIterationSnapshot();
      renderAll();
      if (typeof syncAllSmartSections === "function") syncAllSmartSections();
      alert(`${added} 件の実験データを取り込み、モデル再同定と Iteration #${state.meta.iteration} 更新を完了しました。`);
    }
  };
  reader.readAsText(file);
  event.target.value = "";
}

function removeDatasetRow(idx) {
  state.stage4.dataset.splice(idx, 1);
  saveState();
  renderAll();
}
