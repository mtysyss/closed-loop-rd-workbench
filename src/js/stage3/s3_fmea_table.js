function syncFmeaFromFta() {
  const leafNodes = state.stage2.ftaNodes.filter(n => n.parentId);
  if (!leafNodes.length) {
    alert("Stage 2に子FTAノードがありません。先にFTAを構築してください。");
    return;
  }
  let added = 0;
  leafNodes.forEach(n => {
    if (!state.stage3.fmea.some(f => f.ftaNodeId === n.id)) {
      state.stage3.fmea.push({
        id: "FM-" + (state.stage3.fmea.length + 1),
        ftaNodeId: n.id,
        mode: n.label,
        effect: "顧客要求未達・後工程不良",
        cause: n.detail || "制御因子境界での挙動不安定",
        s: 7, o: 5, d: 4, rpn: 140,
        action: "検証実験・評価条件の具体化",
        verifiedBy: n.verifiedBy || ""
      });
      added++;
    }
  });
  saveState();
  renderStage3();
  alert(`${added} 件のFTAノードをFMEAへ取り込みました。`);
}

function addFmeaManual() {
  const mode = prompt("故障モード（不具合事象）を入力してください:", "新規故障モード");
  if (!mode) return;
  state.stage3.fmea.push({
    id: "FM-" + (state.stage3.fmea.length + 1),
    ftaNodeId: "",
    mode: mode.trim(),
    effect: "性能低下",
    cause: "要因調査中",
    s: 6, o: 4, d: 4, rpn: 96,
    action: "対策検討",
    verifiedBy: ""
  });
  saveState();
  renderStage3();
}

function updateFmeaField(idx, field, val) {
  const item = state.stage3.fmea[idx];
  if (!item) return;
  if (field === "s" || field === "o" || field === "d") {
    item[field] = clampInt(val, 1, 10);
    item.rpn = item.s * item.o * item.d;
  } else {
    item[field] = val;
  }
  saveState();
  renderStage3();
}

function removeFmeaItem(idx) {
  state.stage3.fmea.splice(idx, 1);
  saveState();
  renderStage3();
}

function renderStage3() {
  const m = state.stage3.model;
  const nEl = document.getElementById("s3Y1NameInput");
  const uEl = document.getElementById("s3Y1UnitInput");
  const tEl = document.getElementById("s3Y1TargetInput");
  const tolEl = document.getElementById("s3Y1TolInput");
  const lEl = document.getElementById("s3LambdaInput");
  if (nEl) nEl.value = m.y1Name || "";
  if (uEl) uEl.value = m.unit || "";
  if (tEl) tEl.value = m.y1Target ?? 80;
  if (tolEl) tolEl.value = m.y1Tol ?? 5;
  if (lEl) lEl.value = m.lambda ?? 0.1;

  const fEl = document.getElementById("s3FormulaText");
  if (fEl) {
    const c = m.coeffs || [0,0,0,0,0,0,0];
    fEl.textContent = `Y1_hat = ${c[0].toFixed(3)} + (${c[1].toFixed(3)})*X1 + (${c[2].toFixed(3)})*X2 + (${c[3].toFixed(3)})*X3 + (${c[4].toFixed(4)})*X1^2 + (${c[5].toFixed(4)})*X2^2 + (${c[6].toFixed(4)})*X1*X2`;
  }

  const tbl = document.getElementById("s3FmeaTable");
  if (tbl) {
    tbl.innerHTML = `<thead><tr><th>ID</th><th>FTA紐付</th><th>故障モード</th><th>影響・原因</th><th>S</th><th>O</th><th>D</th><th>RPN</th><th>対策・検証リンク</th><th>操作</th></tr></thead><tbody>` +
      (state.stage3.fmea.length
        ? state.stage3.fmea.map((f, i) => {
            const rpnCls = f.rpn >= 150 ? "b-ng" : (f.rpn >= 80 ? "b-warn" : "b-ok");
            return `<tr>
              <td><strong>${escapeHtml(f.id)}</strong></td>
              <td><span class="badge b-info">${escapeHtml(f.ftaNodeId || "-")}</span></td>
              <td><input type="text" value="${escapeHtml(f.mode)}" onchange="updateFmeaField(${i},'mode',this.value)" style="width:165px;" /></td>
              <td><input type="text" value="${escapeHtml(f.cause)}" onchange="updateFmeaField(${i},'cause',this.value)" style="width:165px;" /></td>
              <td><input type="number" min="1" max="10" value="${f.s}" onchange="updateFmeaField(${i},'s',this.value)" style="width:48px;" /></td>
              <td><input type="number" min="1" max="10" value="${f.o}" onchange="updateFmeaField(${i},'o',this.value)" style="width:48px;" /></td>
              <td><input type="number" min="1" max="10" value="${f.d}" onchange="updateFmeaField(${i},'d',this.value)" style="width:48px;" /></td>
              <td><span class="badge ${rpnCls}">${f.rpn}</span></td>
              <td><input type="text" value="${escapeHtml(f.action)}" onchange="updateFmeaField(${i},'action',this.value)" style="width:155px;" /></td>
              <td><button type="button" class="btn-xs btn-danger" onclick="removeFmeaItem(${i})">削除</button></td>
            </tr>`;
          }).join("")
        : `<tr><td colspan="10" style="color:var(--muted);">FMEA項目がありません。「FTAノードから故障モード取込」または「+ FMEA項目追加」を押してください。</td></tr>`) + `</tbody>`;
  }
}
