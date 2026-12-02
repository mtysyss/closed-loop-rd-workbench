function buildCustomPhenomenonSimulatorPrompt() {
  const domain = (state.meta.domain || "").trim() || "化学プロセス・材料評価系";
  const postProc = (state.meta.postProcess || "").trim() || "特になし";
  const customScope = (document.getElementById("s4CustomSimScopeInput")?.value || "").trim()
    || "操作変数に応じた主要KPIのリアルタイム変化、分布プロファイル、および破綻境界の可視化";

  const y1Name = state.stage3?.model?.y1Name || "目的物性 Y1";
  const y1Unit = state.stage3?.model?.unit || "-";
  const y1Target = state.stage3?.model?.y1Target ?? 80;
  const y1Tol = state.stage3?.model?.y1Tol ?? 5;
  const y2Name = state.stage2?.constraints?.y2Name || "副応答/制約指標 Y2";
  const y2Limit = state.stage2?.constraints?.y2Limit ?? 100;
  const tradeoffMemo = (state.stage2?.constraints?.tradeoffMemo || "").trim();

  const picked = (state.stage1?.features || []).filter(f => f.selected);
  const feats = picked.length ? picked.slice(0, 4) : (state.stage1?.features || []).slice(0, 3);
  const featLines = feats.length
    ? feats.map((f, idx) => `・変数${idx + 1}：${f.name} [${f.id}]（範囲: ${f.min} 〜 ${f.max} ${f.unit}、重要度: ${f.importance || "-"}）`).join("\n")
    : "・変数1：反応温度（100 〜 300 ℃）\n・変数2：原料仕込み比（0.90 〜 1.10 に連動クランプ）\n・変数3：反応時間 / 荷重（1 〜 60）";

  const theories = state.stage2?.theories || [];
  const theoryLines = theories.length
    ? theories.map((t, idx) => `・コア理論${idx + 1}：${t.name}（式: ${t.formula} / 成立範囲: ${t.validRange} / 留意点: ${t.notes || "なし"}）`).join("\n")
    : "・コア理論1：対象現象を支配する標準的な反応速度論・熱力学・または材料力学の基本方程式";

  const topFmea = [...(state.stage3?.fmea || [])]
    .sort((a, b) => (Number(b.rpn) || 0) - (Number(a.rpn) || 0))
    .slice(0, 2);
  const failureNotes = topFmea.length
    ? topFmea.map(r => `${r.mode}（原因: ${r.cause} / RPN:${r.rpn}）`).join("、")
    : "条件逸脱による副反応急増・失活・表面損傷などの破綻挙動";

  return [
    "あなたは計算科学・化学工学・物理シミュレーションの専門家です。",
    "以下の設計仕様に基づき、外部サーバーや追加ライブラリ不要・単一のHTMLファイル（HTML/CSS/JavaScript完結、CSP connect-src 'none' 準拠）だけで動作するインタラクティブ・シミュレーターを作成してください。",
    "",
    "【1. 対象現象と観察スコープ】",
    `・対象とする系・プロセス：${domain}（後工程・使用条件前提：${postProc}）`,
    `・空間・時間スケールおよび可視化対象：${customScope}`,
    `・主要評価指標（KPI）：${y1Name}（目標目安: ${y1Target} ± ${y1Tol} ${y1Unit}）、および制約指標：${y2Name}（許容上限: ${y2Limit}）`,
    "",
    "【2. 操作変数（Input）と制約条件】",
    "ユーザーがスライダーおよび数値入力ボックスで操作できるパラメータと許容範囲は以下の通りとしてください。",
    featLines,
    `・物理・運転上の制約条件：${tradeoffMemo || `${y2Name} が ${y2Limit} を超える領域では破綻・不良モードへ遷移すること`}`,
    "・プリセットボタン：①標準最適条件、②因子不足・未反応条件、③過剰条件・副反応増大、④破綻・被毒限界条件 の4つをワンクリックで切り替えられるようにしてください。",
    "",
    "【3. 適用する物理化学・数理理論（計算ロジックの骨格）】",
    "以下の理論・支配方程式に基づいて計算を行ってください。",
    theoryLines,
    "",
    "【4. 計算上の厳守事項（帳尻合わせの禁止）】",
    "・出力指標（純度、収率、選択率、分子量分布、粗さ、評価値等）を特定の目標値に近づけるための強制補正や固定値クランプは一切行わないでください。",
    `・操作変数と物理化学モデルのみから自律的に収束計算を行い、不適切な運転条件を入力した場合は「${failureNotes}」などの悪化挙動がそのまま数値とグラフ・アニメーションに反映されるようにしてください。`,
    "・連続でスライダーを操作しても計算が発散・フリーズしないよう、数値ガード（ゼロ除算防止・NaNチェック）とCanvas/WebGLのメモリ管理を適切に実装してください。",
    "",
    "【5. UI/UX要件】",
    "・左側に「運転条件スライダー・数値入力・プリセット切替パネル」、中央〜右側に「リアルタイム可視化グラフ・2D/3Dビュー」および「主要KPI数値カード・リスク警告バナー」を配置してください。",
    "・この仮想実験室で検証した条件をClosed-Loop R&D Workbenchへ還流できるよう、現在の入力パラメータと算出KPIをCSVダウンロードできるボタンを実装してください。",
    "※社内機密は含めず、公知の物理化学理論・標準的な数値計算アルゴリズムのみで実装してください。"
  ].join("\n");
}

async function launchCustomPhenomenonSimulatorPrompt() {
  const promptText = buildCustomPhenomenonSimulatorPrompt();
  const res = await AIBridge.launchPrompt(promptText);
  const fb = document.getElementById("s4CustomSimFeedback");
  if (fb) {
    fb.innerHTML = res.copied
      ? `<span class="badge b-ok">コピー完了</span> Stage 1〜3の理論・特徴量・制約を組み込んだシミュレーター生成プロンプトをクリップボードへコピーし、AI画面（${escapeHtml(res.targetUrl)}）を起動しました。Ctrl+V / Cmd+V で貼り付けて生成を実行してください。`
      : `<span class="badge b-warn">手動コピー</span> クリップボード権限が制限されています。`;
  }
}

function renderParityChart() {
  const svg = document.getElementById("s4ParitySvg");
  if (!svg) return;
  const ds = state.stage4.dataset || [];
  const W = 640, H = 260, padL = 52, padR = 24, padT = 24, padB = 38;
  const plotW = W - padL - padR, plotH = H - padT - padB;

  if (!ds.length) {
    svg.innerHTML = `<text x="${W / 2}" y="${H / 2}" text-anchor="middle" font-size="12.5" fill="#64748b">実測データがありません。Stage 4 上部のCSV取込またはデモ読込を実行してください。</text>`;
    return;
  }

  const pts = ds.map(d => {
    const pred = predictY1(Number(d.x1), Number(d.x2), Number(d.x3));
    return { actual: Number(d.y1), pred, source: d.source || "自社実測", ng: !!d.ng };
  });
  const vals = pts.flatMap(p => [p.actual, p.pred]);
  const minV = Math.floor(Math.min(...vals) * 0.92);
  const maxV = Math.ceil(Math.max(...vals) * 1.08) || (minV + 10);
  const scaleX = v => padL + ((v - minV) / (maxV - minV || 1)) * plotW;
  const scaleY = v => padT + plotH - ((v - minV) / (maxV - minV || 1)) * plotH;

  let out = `<rect x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="#f8fafc" stroke="#cbd5e1" />`;
  out += `<line x1="${scaleX(minV)}" y1="${scaleY(minV)}" x2="${scaleX(maxV)}" y2="${scaleY(maxV)}" stroke="#2563eb" stroke-width="1.5" stroke-dasharray="5,4" />`;
  out += `<text x="${padL + plotW / 2}" y="${H - 8}" text-anchor="middle" font-size="11.5" fill="#334155">実測値 Actual (${escapeHtml(state.stage3.model.y1Name)})</text>`;
  out += `<text x="16" y="${padT + plotH / 2}" text-anchor="middle" font-size="11.5" fill="#334155" transform="rotate(-90 16 ${padT + plotH / 2})">予測値 Predicted</text>`;

  pts.forEach(p => {
    const cx = scaleX(p.actual), cy = scaleY(p.pred);
    if (p.ng) {
      out += `<text x="${cx}" y="${cy + 4}" text-anchor="middle" font-size="13" font-weight="bold" fill="#dc2626">×</text>`;
    } else {
      const color = String(p.source).includes("文献") || String(p.source).includes("引用") ? "#0284c7" : "#16a34a";
      out += `<circle cx="${cx}" cy="${cy}" r="4.5" fill="${color}" fill-opacity="0.85" />`;
    }
  });

  out += `<text x="${padL + 8}" y="${padT + 16}" font-size="11" fill="#334155">● 緑: 自社実測 / ● 青: 文献引用 / × 赤: NG・故障事例</text>`;
  svg.innerHTML = out;
}

function exportStandaloneSimulator() {
  const f = state.stage1.features;
  const f1 = f[0] || { id: "X1", name: "因子1", unit: "-", min: 0, max: 30 };
  const f2 = f[1] || { id: "X2", name: "因子2", unit: "-", min: 80, max: 200 };
  const f3 = f[2] || { id: "X3", name: "因子3", unit: "-", min: 0, max: 2 };
  const payload = JSON.stringify({
    domain: state.meta.domain,
    iteration: state.meta.iteration,
    features: [f1, f2, f3],
    model: state.stage3.model,
    constraints: state.stage2.constraints,
    dataset: state.stage4.dataset,
    maxRpn: state.stage3.fmea.reduce((m, r) => Math.max(m, Number(r.rpn) || 0), 0)
  });

  const html = [
    "<!DOCTYPE html><html lang=\"ja\"><head><meta charset=\"UTF-8\" />",
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'self' 'unsafe-inline' data: blob:; connect-src 'none';\" />",
    `<title>Standalone Simulator (Iter #${state.meta.iteration})</title>`,
    "<style>body{font-family:sans-serif;max-width:860px;margin:20px auto;padding:0 16px;color:#0f172a;background:#f8fafc;}",
    ".card{background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:16px;margin-bottom:16px;}",
    ".grid{display:grid;grid-template-columns:1fr 1fr;gap:16px;}@media(max-width:700px){.grid{grid-template-columns:1fr;}}",
    "table{width:100%;border-collapse:collapse;}th,td{border-bottom:1px solid #e2e8f0;padding:8px;text-align:left;font-size:13px;}",
    ".badge{padding:3px 8px;border-radius:4px;font-size:12px;font-weight:bold;}.ok{background:#dcfce7;color:#166534;}.ng{background:#fee2e2;color:#991b1b;}",
    "</style></head><body>",
    `<div class="card"><h2>${escapeHtml(state.meta.domain || "R&D Simulator")}（現場配布用・無通信単体版 Iter #${state.meta.iteration}）</h2>`,
    "<div class=\"grid\"><div id=\"sliders\"></div><div><table><thead><tr><th>項目</th><th>予測・判定</th></tr></thead><tbody id=\"kpi\"></tbody></table><div id=\"warn\" style=\"margin-top:8px;\"></div></div></div></div>",
    "<script>",
    `const CFG = ${payload};`,
    "let vals = CFG.features.map(x => (Number(x.min) + Number(x.max)) / 2);",
    "function calc() {",
    "  const c = CFG.model.coeffs || [50, 0.5, 0.2, 1.0, 0, 0, 0];",
    "  const [x1, x2, x3] = vals;",
    "  const y1 = c[0] + c[1]*x1 + c[2]*x2 + c[3]*x3 + (c[4]||0)*x1*x1 + (c[5]||0)*x2*x2 + (c[6]||0)*x1*x2;",
    "  const y2 = 20 + 0.4*x1 + 0.35*x2 + 8*x3;",
    "  const ng = y2 > Number(CFG.constraints.y2Limit || 100);",
    "  document.getElementById('kpi').innerHTML = `<tr><td>予測 ${CFG.model.y1Name}</td><td><strong>${y1.toFixed(2)} ${CFG.model.unit}</strong></td></tr>` +",
    "    `<tr><td>副応答 ${CFG.constraints.y2Name}</td><td>${y2.toFixed(1)} (上限: ${CFG.constraints.y2Limit})</td></tr>` +",
    "    `<tr><td>判定</td><td><span class='badge ${ng ? \"ng\" : \"ok\"}'>${ng ? \"NG制約超過\" : \"許容範囲内\"}</span></td></tr>`;",
    "}",
    "function render() {",
    "  document.getElementById('sliders').innerHTML = CFG.features.map((f, i) => `<div style='margin-bottom:10px;'><div><strong>${f.name}</strong>: <span id='lbl_${i}'>${vals[i].toFixed(2)}</span> ${f.unit}</div><input type='range' min='${f.min}' max='${f.max}' step='${(f.max-f.min)/100||0.1}' value='${vals[i]}' style='width:100%;' oninput='vals[${i}]=parseFloat(this.value);document.getElementById(\"lbl_${i}\").textContent=vals[${i}].toFixed(2);calc();'/></div>`).join('');",
    "  calc();",
    "}",
    "render();",
    "<" + "/script></body></html>"
  ].join("\n");

  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `standalone_simulator_iter${state.meta.iteration}.html`;
  a.click();
  URL.revokeObjectURL(a.href);
}