function addFuncTreeNodePrompt() {
  const title = prompt("機能タイトルを入力してください:", "新規サブ機能");
  if (!title) return;
  const parentId = state.stage1.funcTree[0]?.id || null;
  const desc = prompt("詳細説明（ホバー吹き出し表示内容）:", "要求達成および後工程成立のための機能詳細") || "";
  state.stage1.funcTree.push({
    id: "FN-" + (Date.now() % 10000),
    parentId,
    category: parentId ? "要求機能" : "主機能",
    autoType: "手動追加",
    title: title.trim(),
    desc: desc.trim()
  });
  saveState();
  renderStage1();
}

function renderFuncTreeHtml(parentId = null, depth = 0) {
  const children = state.stage1.funcTree.filter(n => (n.parentId || null) === parentId);
  if (!children.length) return "";
  return children.map(node => {
    const badgeCls = node.category === "主機能" ? "b-info" : (node.category === "後工程機能" ? "b-warn" : "b-ok");
    return `
      <div style="margin-left:${depth * 22}px;">
        <div class="tree-node">
          <span class="badge ${badgeCls}">${escapeHtml(node.category)}</span>
          <span class="badge" style="background:#e2e8f0;color:#334155;">${escapeHtml(node.autoType)}</span>
          <strong>${escapeHtml(node.title)}</strong>
          <button type="button" class="btn-xs btn-danger" onclick="deleteFuncNodeCascade('${node.id}');renderStage1();">削除</button>
          <div class="hover-popover">
            <div style="font-weight:700;margin-bottom:3px;">[${escapeHtml(node.id)}] ${escapeHtml(node.title)}</div>
            <div>${escapeHtml(node.desc || "詳細説明なし")}</div>
          </div>
        </div>
        ${renderFuncTreeHtml(node.id, depth + 1)}
      </div>
    `;
  }).join("");
}
