const FTA_TAG_LABELS = {
  "": "タグなし",
  "data_gap": "データ欠損/外挿",
  "theory_gap": "理論未解明",
  "process_limit": "工程/設備制約",
  "eval_limit": "評価/検出限界"
};

function setFtaMode(mode) {
  state.stage2.ftaMode = mode;
  saveState();
  renderStage2();
}

function seedFtaFromStage1() {
  const mode = state.stage2.ftaMode || "function";
  const topLabel = mode === "function"
    ? (state.meta.domain || "対象製品") + "の主要機能未達・後工程不良"
    : "異常発生・モデル予測と実測の著しい乖離事象";
  const topId = "FTA-" + (Date.now() % 10000);
  ((nodeObj) => { const _ftaExists = state.stage2.ftaNodes.some(n => n.label === nodeObj.label && (n.parentId || '') === (nodeObj.parentId || '')); if (!_ftaExists) state.stage2.ftaNodes.push(nodeObj); })({
    id: topId, mode, parentId: null, childGate: "OR",
    label: topLabel, detail: "Stage 1の要求・機能系統図から展開されたトップ事象", tag: "", verifiedBy: ""
  });
  state.stage1.features.filter(f => f.selected).slice(0, 2).forEach((f, i) => {
    ((nodeObj) => { const _ftaExists = state.stage2.ftaNodes.some(n => n.label === nodeObj.label && (n.parentId || '') === (nodeObj.parentId || '')); if (!_ftaExists) state.stage2.ftaNodes.push(nodeObj); })({
      id: topId + "-" + (i + 1), mode, parentId: topId, childGate: "OR",
      label: f.name + "(" + f.id + ")の境界領域での挙動不安定・データ不足",
      detail: "範囲 " + f.min + "〜" + f.max + f.unit + " における理論・実測ギャップ",
      tag: i === 0 ? "data_gap" : "theory_gap", verifiedBy: ""
    });
  });
  saveState();
  renderStage2();
}

function addFtaNodePrompt(parentId) {
  const mode = state.stage2.ftaMode || "function";
  const label = prompt("FTA事象名を入力してください:", parentId ? "下位要因事象（または中間事象）" : "トップ事象");
  if (!label) return;
  ((nodeObj) => { const _ftaExists = state.stage2.ftaNodes.some(n => n.label === nodeObj.label && (n.parentId || '') === (nodeObj.parentId || '')); if (!_ftaExists) state.stage2.ftaNodes.push(nodeObj); })({
    id: "FTA-" + (Date.now() % 10000),
    mode,
    parentId,
    childGate: "OR",
    label: label.trim(),
    detail: "",
    tag: parentId ? "data_gap" : "",
    verifiedBy: ""
  });
  saveState();
  renderStage2();
}

function updateFtaNodeField(nodeId, field, value) {
  const node = state.stage2.ftaNodes.find(n => n.id === nodeId);
  if (!node) return;
  node[field] = value;
  saveState();
  renderStage2();
}

function renderFtaTreeHtml(mode, parentId = null, depth = 0) {
  const nodes = state.stage2.ftaNodes.filter(n => (n.mode || "function") === mode && (n.parentId || null) === parentId);
  if (!nodes.length) return "";
  return nodes.map(n => {
    const children = state.stage2.ftaNodes.filter(c => (c.mode || "function") === mode && (c.parentId || null) === n.id);
    const hasChildren = children.length > 0;
    const cGate = n.childGate || n.gate || "OR";
    const gateBadge = hasChildren
      ? '<span class="badge" style="background:' + (cGate === "AND" ? "#b45309" : "#334155") + ';color:#fff;">下位結合: ' + escapeHtml(cGate) + '</span>'
      : '<span class="badge" style="background:#e2e8f0;color:#475569;">基本事象</span>';
    const tagText = FTA_TAG_LABELS[n.tag || ""] || "";
    const tagBadge = n.tag ? '<span class="badge b-warn">' + escapeHtml(tagText) + '</span>' : "";
    const verBadge = n.verifiedBy ? '<span class="badge b-ok">検証:' + escapeHtml(n.verifiedBy) + '</span>' : "";
    const childHtml = hasChildren
      ? '<div style="margin-left:14px;padding-left:10px;border-left:2px ' + (cGate === "AND" ? "solid #d97706" : "dashed #94a3b8") + ';">' + renderFtaTreeHtml(mode, n.id, depth + 1) + '</div>'
      : "";
    return '<div style="margin-top:4px;">' +
      '<div class="tree-node">' +
        '<span class="badge b-info">' + escapeHtml(n.id) + '</span> ' +
        gateBadge + ' ' +
        '<span>' + escapeHtml(n.label) + '</span> ' +
        tagBadge + ' ' + verBadge +
        '<div class="hover-popover" style="min-width:330px;background:#ffffff;color:var(--text);border:1px solid #94a3b8;">' +
          '<div style="font-weight:700;margin-bottom:6px;color:var(--primary);">ノード編集 [' + escapeHtml(n.id) + ']</div>' +
          '<div class="form-group" style="margin-bottom:5px;">' +
            '<label>事象ラベル</label>' +
            '<input type="text" value="' + escapeHtml(n.label) + '" onchange="updateFtaNodeField(\'' + n.id + '\',\'label\',this.value)" />' +
          '</div>' +
          '<div class="form-row" style="margin-bottom:5px;">' +
            '<div class="form-group">' +
              '<label>下位子ノード結合ゲート</label>' +
              '<select onchange="updateFtaNodeField(\'' + n.id + '\',\'childGate\',this.value)">' +
                '<option value="OR" ' + (cGate === "OR" ? "selected" : "") + '>OR（いずれか発生）</option>' +
                '<option value="AND" ' + (cGate === "AND" ? "selected" : "") + '>AND（すべて同時発生）</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-group">' +
              '<label>性質タグ（基本事象用）</label>' +
              '<select onchange="updateFtaNodeField(\'' + n.id + '\',\'tag\',this.value)">' +
                '<option value="" ' + (!n.tag ? "selected" : "") + '>なし</option>' +
                '<option value="data_gap" ' + (n.tag === "data_gap" ? "selected" : "") + '>データ欠損/外挿</option>' +
                '<option value="theory_gap" ' + (n.tag === "theory_gap" ? "selected" : "") + '>理論未解明</option>' +
                '<option value="process_limit" ' + (n.tag === "process_limit" ? "selected" : "") + '>工程/設備制約</option>' +
                '<option value="eval_limit" ' + (n.tag === "eval_limit" ? "selected" : "") + '>評価/検出限界</option>' +
              '</select>' +
            '</div>' +
            '<div class="form-group">' +
              '<label>検証リンク</label>' +
              '<input type="text" style="width:85px;" placeholder="RUN-1" value="' + escapeHtml(n.verifiedBy || "") + '" onchange="updateFtaNodeField(\'' + n.id + '\',\'verifiedBy\',this.value)" />' +
            '</div>' +
          '</div>' +
          '<div style="display:flex;gap:6px;justify-content:flex-end;">' +
            '<button type="button" class="btn-xs" onclick="addFtaNodePrompt(\'' + n.id + '\')">+ 下位/入れ子要因追加</button>' +
            '<button type="button" class="btn-xs btn-danger" onclick="deleteFtaNodeCascade(\'' + n.id + '\');renderAll();">削除</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      childHtml +
    '</div>';
  }).join("");
}
