function confirmRequirementsAndGenerate() {
  if (!state.stage1.requirements.length) {
    alert("先に1件以上の要求事項を追加または採用してください。");
    return;
  }
  state.meta.requirementsConfirmed = true;
  if (!state.stage1.funcTree.length) {
    state.stage1.funcTree = [
      { id: "FN-1", parentId: null, category: "主機能", autoType: "自動生成", title: `${state.meta.domain || "対象製品"}の目標機能を実現する`, desc: "顧客要求事項を全項目満たす中核機能" },
      ...state.stage1.requirements.map((r, i) => ({
        id: "FN-" + (i + 2), parentId: "FN-1", category: "要求機能", autoType: "自動生成",
        title: `${r.title}（${r.metric}: ${r.target}±${r.tol}）`, desc: "確定要求から自動展開された要求機能ノード"
      })),
      { id: "FN-POST", parentId: "FN-1", category: "後工程機能", autoType: "自動生成", title: "後工程・加工プロセスで不具合なく成立する", desc: state.meta.postProcess || "後工程での成膜・硬化・加工適合性" }
    ];
  }
  if (!state.stage1.features.length) {
    state.stage1.features = [
      { id: "X1", name: "主成分・架橋比率", unit: "wt%", min: 5, max: 25, reqId: state.stage1.requirements[0]?.id || "REQ-1", impact: 5, controllability: 5, cost: 2, score: 90, selected: true },
      { id: "X2", name: "プロセス反応・硬化温度", unit: "℃", min: 100, max: 180, reqId: state.stage1.requirements[0]?.id || "REQ-1", impact: 5, controllability: 4, cost: 2, score: 85, selected: true },
      { id: "X3", name: "触媒・添加剤濃度", unit: "wt%", min: 0.1, max: 2.0, reqId: state.stage1.requirements[1]?.id || "REQ-1", impact: 4, controllability: 4, cost: 3, score: 78, selected: true }
    ];
  }
  saveState();
  renderAll();
}

function addManualFeaturePrompt() {
  const name = prompt("特徴量（制御因子）名:", "新規制御因子");
  if (!name) return;
  const idx = state.stage1.features.length + 1;
  state.stage1.features.push({
    id: "X" + idx, name: name.trim(), unit: "-", min: 0, max: 100,
    reqId: state.stage1.requirements[0]?.id || "", impact: 4, controllability: 4, cost: 3, score: 75, selected: true
  });
  saveState();
  renderStage1();
}

function toggleFeatureSelected(idx, checked) {
  if (state.stage1.features[idx]) {
    state.stage1.features[idx].selected = checked;
    saveState();
  }
}

function confirmStage1AndGoStage2() {
  if (!state.meta.requirementsConfirmed) confirmRequirementsAndGenerate();
  const picked = state.stage1.features.filter(f => f.selected).map(f => `${f.id}:${f.name}(${f.min}〜${f.max}${f.unit})`).join(", ");
  const reqSummary = state.stage1.requirements.map(r => `${r.title}[${r.target}±${r.tol}]`).join(", ");
  if (!state.meta.theoryCondition) {
    state.meta.theoryCondition = `重点特徴量: ${picked} / 確定要求: ${reqSummary} / 後工程: ${state.meta.postProcess || "未設定"}`;
  }
  saveState();
  switchStage(2);
  renderAll();
}

function renderStage1() {
  initS1AiBridge();
  const domSpan = document.getElementById("s1DomainSummaryText");
  const postSpan = document.getElementById("s1PostSummaryText");
  if (domSpan) domSpan.textContent = state.meta.domain || "未設定";
  if (postSpan) postSpan.textContent = state.meta.postProcess || "未設定";

  const badge = document.getElementById("s1ConfirmBadge");
  if (badge) {
    badge.className = state.meta.requirementsConfirmed ? "badge b-ok" : "badge b-warn";
    badge.textContent = state.meta.requirementsConfirmed ? "要求確定済" : "未確定";
  }

  const refBox = document.getElementById("s1RefListBox");
  if (refBox) {
    refBox.innerHTML = state.stage1.references.length
      ? state.stage1.references.map((r, i) => `
        <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid #e2e8f0;font-size:12px;">
          <div>
            <span class="badge b-info">${escapeHtml(r.category)}</span>
            ${r.url ? `<a href="${escapeHtml(r.url)}" target="_blank" rel="noopener noreferrer" style="font-weight:600;color:var(--accent);">${escapeHtml(r.title)} ↗</a>` : `<strong>${escapeHtml(r.title)}</strong>`}
          </div>
          <button type="button" class="btn-xs btn-danger" onclick="removeReferenceItem(${i})">削除</button>
        </div>`).join("")
      : `<div style="color:var(--muted);font-size:12px;">文献未登録です。AI調査結果を貼り付けるか「＋ 文献・資料を手動登録」から追加できます。</div>`;
  }

  const candTbl = document.getElementById("s1CandidateTable");
  if (candTbl) {
    candTbl.innerHTML = `<thead><tr><th>優先</th><th>出典</th><th>要求候補（AI調査結果）</th><th>指標/目安</th><th>選択</th></tr></thead><tbody>` +
      (state.stage1.reqCandidates.length
        ? state.stage1.reqCandidates.map((c, i) => `<tr>
            <td>★${c.priority}</td>
            <td><span class="badge b-info">${escapeHtml(c.sourceType)}</span></td>
            <td><strong>${escapeHtml(c.title)}</strong><div style="font-size:11px;color:var(--muted);">${escapeHtml(c.rationale || "")}</div></td>
            <td>${escapeHtml(c.metric)}: ${c.target}±${c.tol}</td>
            <td>${c.adopted ? `<span class="badge b-ok">採用済</span>` : `<button type="button" class="btn-xs btn-primary" onclick="adoptCandidateRequirement(${i})">採用</button>`}</td>
          </tr>`).join("")
        : `<tr><td colspan="5" style="color:var(--muted);">「＋ AI調査結果を貼り付け」を押して、AIの調査結果テキストを取り込んでください。</td></tr>`) + `</tbody>`;
  }

  const reqTbl = document.getElementById("s1ReqConfirmedTable");
  if (reqTbl) {
    reqTbl.innerHTML = `<thead><tr><th>ID</th><th>選択済み要求事項</th><th>評価指標</th><th>目標±許容</th><th>操作</th></tr></thead><tbody>` +
      (state.stage1.requirements.length
        ? state.stage1.requirements.map((r, i) => `<tr>
            <td><strong>${escapeHtml(r.id)}</strong></td>
            <td>${escapeHtml(r.title)}</td>
            <td>${escapeHtml(r.metric)}</td>
            <td>${r.target} ± ${r.tol}</td>
            <td><button type="button" class="btn-xs btn-danger" onclick="removeConfirmedRequirement(${i})">削除</button></td>
          </tr>`).join("")
        : `<tr><td colspan="5" style="color:var(--muted);">上の[S1-2]で「採用」を押すか、「＋ 要求手入力」で追加してください。</td></tr>`) + `</tbody>`;
  }

  const treeBox = document.getElementById("s1FuncTreeContainer");
  if (treeBox) {
    treeBox.innerHTML = state.stage1.funcTree.length
      ? renderFuncTreeHtml(null, 0)
      : `<div style="color:var(--muted);font-size:12px;">左の「要求を確定して機能系統図・特徴量を自動生成」を押すと展開されます。</div>`;
  }

  const featTbl = document.getElementById("s1FeatureTable");
  if (featTbl) {
    featTbl.innerHTML = `<thead><tr><th>採用</th><th>ID</th><th>特徴量(X)</th><th>想定範囲</th><th>関連要求</th><th>感度/制御性</th><th>スコア</th><th>操作</th></tr></thead><tbody>` +
      (state.stage1.features.length
        ? state.stage1.features.map((f, i) => `<tr>
            <td><input type="checkbox" ${f.selected ? "checked" : ""} onchange="toggleFeatureSelected(${i}, this.checked)" /></td>
            <td><strong>${escapeHtml(f.id)}</strong></td>
            <td>${escapeHtml(f.name)}</td>
            <td>${f.min} 〜 ${f.max} ${escapeHtml(f.unit)}</td>
            <td><span class="badge b-info">${escapeHtml(f.reqId)}</span></td>
            <td>感度:${f.impact} / 制御:${f.controllability}</td>
            <td><strong>${f.score}</strong></td>
            <td><button type="button" class="btn-xs btn-danger" onclick="deleteFeatureCascade('${f.id}');renderAll();">削除</button></td>
          </tr>`).join("")
        : `<tr><td colspan="8" style="color:var(--muted);">特徴量が未生成です。</td></tr>`) + `</tbody>`;
  }
}
