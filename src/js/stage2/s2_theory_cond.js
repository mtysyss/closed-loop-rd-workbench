function updateS2TheoryCond() {
  state.meta.theoryCondition = document.getElementById("s2TheoryCondInput")?.value || "";
  saveState();
}

async function launchAiTheorySearch() {
  const cond = (document.getElementById("s2TheoryCondInput")?.value || state.meta.theoryCondition || "").trim();
  const prompt = [
    "あなたは物理化学・反応工学・材料科学の専門家です。",
    "以下の対象系・特徴量条件に関して、現象を支配する公知の物理化学理論式・速度論・構成則を調査し整理してください。",
    "",
    "【対象分野（一般化名称）】",
    state.meta.domain || "汎用化学・材料プロセス",
    "",
    "【理論調査条件（重点特徴量・要求・後工程前提）】",
    cond || "未設定",
    "",
    "【出力形式】",
    "関連特徴量ID | 理論・法則名 | 支配方程式（数式表現） | 文献上の成立範囲 | 前提条件・破綻/副反応限界",
    "※社内機密は含めず、教科書・学術論文レベルの公知理論で回答してください。"
  ].join("\n");

  const res = await AIBridge.launchPrompt(prompt);
  const fb = document.getElementById("s2AiFeedback");
  if (fb) {
    fb.innerHTML = res.copied
      ? `<span class="badge b-ok">コピー完了</span> 理論調査プロンプトをコピーし、AI画面（${escapeHtml(res.targetUrl)}）を起動しました。`
      : `<span class="badge b-warn">手動コピー</span> クリップボード権限が制限されています。`;
  }
}

function generateTheoryTemplatesFromFeatures() {
  const picked = state.stage1.features.filter(f => f.selected);
  if (!picked.length) {
    alert("Stage 1で採用されている特徴量がありません。");
    return;
  }
  picked.forEach(f => {
    if (!state.stage2.theories.some(t => t.featureId === f.id)) {
      const _newTh = ({
        id: "TH-" + (state.stage2.theories.length + 1),
        featureId: f.id,
        name: `${f.name}に関する支配理論・経験則`,
        formula: `Y = f(${f.id}) [Arrhenius / Flory-Fox / 拡散律速等を入力]`,
        validRange: `${f.min} 〜 ${f.max} ${f.unit}`,
        notes: state.meta.theoryCondition || "成立範囲外での副反応・劣化制約を確認"
      });
  state.stage2.theories.push(_newTh);
  if (typeof autoHydrateFromTheory === 'function') autoHydrateFromTheory(_newTh);
    }
  });
  saveState();
  if (state.stage2.theories.length && typeof autoHydrateFromTheory === 'function') { autoHydrateFromTheory(state.stage2.theories[state.stage2.theories.length - 1]); }
  renderStage2();
}

function addTheoryManual() {
  const name = prompt("適用理論・法則名を入力してください:", "Arrhenius型反応速度式");
  if (!name) return;
  const formula = prompt("数式・関係式:", "k(T) = A * exp(-Ea / (R * T))") || "";
  const featId = state.stage1.features[0]?.id || "X1";
  const _newTh = ({
    id: "TH-" + (state.stage2.theories.length + 1),
    featureId: featId,
    name: name.trim(),
    formula: formula.trim(),
    validRange: "標準条件範囲",
    notes: ""
  });
  state.stage2.theories.push(_newTh);
  if (typeof autoHydrateFromTheory === 'function') autoHydrateFromTheory(_newTh);
  saveState();
  if (state.stage2.theories.length && typeof autoHydrateFromTheory === 'function') { autoHydrateFromTheory(state.stage2.theories[state.stage2.theories.length - 1]); }
  renderStage2();
}

function removeTheoryItem(idx) {
  state.stage2.theories.splice(idx, 1);
  saveState();
  if (state.stage2.theories.length && typeof autoHydrateFromTheory === 'function') { autoHydrateFromTheory(state.stage2.theories[state.stage2.theories.length - 1]); }
  renderStage2();
}
