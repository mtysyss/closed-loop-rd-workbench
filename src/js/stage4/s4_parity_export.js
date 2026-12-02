function renderParityChartSvg() {
  const box = document.getElementById("s4ParitySvgBox");
  if (!box) return;
  const data = state.stage4.dataset || [];
  const target = Number(state.stage3.model.y1Target) || 85;
  const tol = Number(state.stage3.model.y1Tol) || 5;

  const vals = data.flatMap(d => [Number(d.y1), predictY1(Number(d.x1), Number(d.x2), Number(d.x3))]);
  vals.push(target - tol * 2, target + tol * 2);
  const minV = Math.floor(Math.min(...vals, 40) - 5);
  const maxV = Math.ceil(Math.max(...vals, 100) + 5);
  const span = Math.max(1e-6, maxV - minV);

  const w = 640, h = 230, pad = 36;
  const toX = v => pad + ((v - minV) / span) * (w - pad * 2);
  const toY = v => h - pad - ((v - minV) / span) * (h - pad * 2);

  const internalNearTarget = data.filter(d => d.source === "internal" && Math.abs(Number(d.y1) - target) <= tol).length;
  const gapRect = internalNearTarget < 2
    ? '<rect x="' + toX(target - tol) + '" y="' + pad + '" width="' + Math.max(8, toX(target + tol) - toX(target - tol)) + '" height="' + (h - pad * 2) + '" fill="#f59e0b" fill-opacity="0.18" stroke="#d97706" stroke-dasharray="4,3" />'
    : "";

  const pointsSvg = data.map(d => {
    const actual = Number(d.y1);
    const pred = predictY1(Number(d.x1), Number(d.x2), Number(d.x3));
    const cx = toX(actual), cy = toY(pred);
    if (d.isNg) {
      return '<text x="' + cx + '" y="' + (cy + 4) + '" font-size="13" font-weight="bold" text-anchor="middle" fill="#dc2626">×</text>';
    }
    const color = d.source === "literature" ? "#0284c7" : "#0f766e";
    return '<circle cx="' + cx + '" cy="' + cy + '" r="5" fill="' + color + '" stroke="#fff" stroke-width="1.2" />';
  }).join("");

  box.innerHTML =
    '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '">' +
      gapRect +
      '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad) + '" y2="' + pad + '" stroke="#94a3b8" stroke-dasharray="4,4" />' +
      '<line x1="' + pad + '" y1="' + (h - pad) + '" x2="' + (w - pad) + '" y2="' + (h - pad) + '" stroke="#64748b" />' +
      '<line x1="' + pad + '" y1="' + pad + '" x2="' + pad + '" y2="' + (h - pad) + '" stroke="#64748b" />' +
      pointsSvg +
      '<text x="' + pad + '" y="18" font-size="11" font-weight="bold" fill="#0284c7">● 文献引用領域</text>' +
      '<text x="' + (pad + 105) + '" y="18" font-size="11" font-weight="bold" fill="#0f766e">● 自社実験領域</text>' +
      '<text x="' + (pad + 210) + '" y="18" font-size="11" font-weight="bold" fill="#dc2626">× NG発生点</text>' +
      '<text x="' + (pad + 300) + '" y="18" font-size="11" font-weight="bold" fill="#b45309">■ 目標予測に必要な欠損領域</text>' +
      '<text x="' + (w / 2) + '" y="' + (h - 8) + '" font-size="11" text-anchor="middle" fill="#475569">実測値 Y1 (' + minV + ' 〜 ' + maxV + ')</text>' +
    '</svg>';
}

function exportStandaloneSimulatorHtml() {
  const f = state.stage1.features;
  const f1 = f[0] || { id: "X1", name: "因子1", unit: "-", min: 0, max: 30 };
  const f2 = f[1] || { id: "X2", name: "因子2", unit: "-", min: 80, max: 200 };
  const f3 = f[2] || { id: "X3", name: "因子3", unit: "-", min: 0, max: 2 };
  const c = state.stage3.model.coeffs || [50, 1, 0.1, 1, 0, 0, 0];
  const maxRpn = state.stage3.fmea.reduce((m, r) => Math.max(m, Number(r.rpn) || 0), 0);
  const refPts = (state.stage4.dataset || []).map(d => ({ x1: Number(d.x1), x2: Number(d.x2), x3: Number(d.x3) }));

  const cfg = {
    title: state.meta.projectName,
    iteration: state.meta.iteration,
    y1Name: state.stage3.model.y1Name,
    unit: state.stage3.model.unit,
    target: Number(state.stage3.model.y1Target) || 85,
    tol: Number(state.stage3.model.y1Tol) || 5,
    y2Name: state.stage2.constraints.y2Name,
    y2Limit: Number(state.stage2.constraints.y2Limit) || 100,
    coeffs: c,
    maxRpn,
    refPts,
    f1, f2, f3
  };

  const parts = [
    '<!DOCTYPE html><html lang="ja"><head><meta charset="UTF-8">',
    '<meta http-equiv="Content-Security-Policy" content="default-src \'self\' \'unsafe-inline\'; connect-src \'none\';">',
    '<title>' + escapeHtml(cfg.title) + ' - 配布用シミュレータ</title>',
    '<style>body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;max-width:780px;margin:24px auto;padding:0 16px;background:#f8fafc;color:#1e293b}',
    '.card{background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:16px;margin-bottom:14px;box-shadow:0 1px 2px rgba(0,0,0,0.04)}',
    'h2{margin:0 0 6px 0;font-size:18px;color:#0f766e}table{width:100%;border-collapse:collapse;font-size:13px}',
    'th,td{padding:8px;border-bottom:1px solid #e2e8f0;text-align:left}th{background:#f1f5f9;color:#475569}',
    '.badge{display:inline-block;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:700}',
    '.b-ok{background:#dcfce7;color:#166534}.b-warn{background:#fef3c7;color:#92400e}.b-ng{background:#fee2e2;color:#991b1b}',
    'input[type="number"]{padding:3px 6px;border:1px solid #cbd5e1;border-radius:4px;font-size:12.5px}',
    'button{padding:6px 12px;border-radius:5px;border:1px solid #0f766e;background:#0f766e;color:#fff;font-size:12.5px;font-weight:600;cursor:pointer}</style></head><body>',
    '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">',
    '<div><h2>' + escapeHtml(cfg.title) + '（現場検討用シミュレータ）</h2>',
    '<div style="font-size:12px;color:#475569;">🔒 外部通信ゼロ・ローカル完結モデル（Iteration #' + cfg.iteration + ' / CSP遮断保証）</div></div>',
    '<button type="button" onclick="saveCsv()">検討条件をCSV保存</button></div><div id="sliders" style="margin-top:14px;"></div></div>',
    '<div class="card"><table><thead><tr><th>評価項目</th><th>予測値 / 判定</th></tr></thead><tbody id="kpiBody"></tbody></table><div id="warnBox" style="margin-top:10px;"></div></div>',
    '<script>',
    'const CFG = ' + JSON.stringify(cfg) + ';',
    'const vals = { x1: (CFG.f1.min+CFG.f1.max)/2, x2: (CFG.f2.min+CFG.f2.max)/2, x3: (CFG.f3.min+CFG.f3.max)/2 };',
    'function estUnc(x1,x2,x3){if(!CFG.refPts.length)return{sigma:12.0,minDist:1.0,status:"未踏・外挿領域"};const r1=Math.max(1e-6,CFG.f1.max-CFG.f1.min),r2=Math.max(1e-6,CFG.f2.max-CFG.f2.min),r3=Math.max(1e-6,CFG.f3.max-CFG.f3.min);let md=Infinity;CFG.refPts.forEach(p=>{const d=Math.hypot((p.x1-x1)/r1,(p.x2-x2)/r2,(p.x3-x3)/r3);if(d<md)md=d;});const sigma=Number((1.8+md*14.5).toFixed(2));const status=md<0.15?"実績近傍（高信頼）":(md<0.35?"補間領域":"未踏・外挿領域（要検証）");return{sigma,minDist:Number(md.toFixed(3)),status};}',
    'function calc(){const{x1,x2,x3}=vals,c=CFG.coeffs;const y1=c[0]+c[1]*x1+c[2]*x2+c[3]*x3+c[4]*x1*x1+c[5]*x2*x2+c[6]*x1*x2;const y2=0.65*y1+1.1*x1+0.12*x2-15;const unc=estUnc(x1,x2,x3),ci95=(unc.sigma*1.96).toFixed(1);const inSpec=Math.abs(y1-CFG.target)<=CFG.tol,isNg=y2>CFG.y2Limit;const riskPct=Math.min(99,Math.round((isNg?65:15)+unc.minDist*40+(CFG.maxRpn/1000)*20));',
    'document.getElementById("kpiBody").innerHTML="<tr><td><strong>予測 "+CFG.y1Name+"</strong></td><td><strong style=\\"font-size:16px;color:#0f766e;\\">"+y1.toFixed(2)+" ± "+ci95+" "+CFG.unit+"</strong> <span class=\\"badge "+(inSpec?"b-ok":"b-warn")+"\\">"+(inSpec?"目標範囲内":"目標外")+"</span>（目標: "+CFG.target+"±"+CFG.tol+"）</td></tr><tr><td><strong>副応答 "+CFG.y2Name+"</strong></td><td><strong>"+y2.toFixed(1)+"</strong>（上限: "+CFG.y2Limit+"） <span class=\\"badge "+(isNg?"b-ng":"b-ok")+"\\">"+(isNg?"NG制約超過":"許容内")+"</span></td></tr><tr><td><strong>探索空間領域判定</strong></td><td><span class=\\"badge "+(unc.minDist>=0.35?"b-ng":(unc.minDist>=0.15?"b-warn":"b-ok"))+"\\">"+unc.status+"</span>（最近傍距離: "+unc.minDist+"）</td></tr><tr><td><strong>後工程・FMEA故障リスク指数</strong></td><td><strong>"+riskPct+"%</strong> <span class=\\"badge "+(riskPct>=60?"b-ng":(riskPct>=35?"b-warn":"b-ok"))+"\\">"+(riskPct>=60?"高リスク":(riskPct>=35?"中リスク":"低リスク"))+"</span></td></tr>";',
    'const msgs=[];if(unc.minDist>=0.35)msgs.push("<div class=\\"badge b-warn\\" style=\\"display:block;margin-bottom:4px;\\">⚠ 外挿警告：既存実験データから離れた未踏領域です（±95%CI拡大）。</div>");if(isNg)msgs.push("<div class=\\"badge b-ng\\" style=\\"display:block;margin-bottom:4px;\\">🚨 NG制約警告："+CFG.y2Name+" が許容上限を超過しています。</div>");document.getElementById("warnBox").innerHTML=msgs.join("")||"<div class=\\"badge b-ok\\" style=\\"display:block;\\">✓ 許容プロセスウィンドウ内の安定条件です。</div>";}',
    'function saveCsv(){const{x1,x2,x3}=vals,c=CFG.coeffs;const y1=c[0]+c[1]*x1+c[2]*x2+c[3]*x3+c[4]*x1*x1+c[5]*x2*x2+c[6]*x1*x2;const y2=0.65*y1+1.1*x1+0.12*x2-15;const csv="X1,X2,X3,Pred_Y1,Pred_Y2\\n"+x1+","+x2+","+x3+","+y1.toFixed(2)+","+y2.toFixed(2);const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8;"}));a.download="standalone_condition.csv";a.click();}',
    'const sDiv=document.getElementById("sliders");[["x1",CFG.f1],["x2",CFG.f2],["x3",CFG.f3]].forEach(([k,m])=>{const step=(m.max-m.min)/100||0.1;const d=document.createElement("div");d.style.marginBottom="12px";d.innerHTML="<div style=\\"display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:600;margin-bottom:4px;\\"><span>"+m.id+": "+m.name+"</span><span><input type=\\"number\\" id=\\"num_"+k+"\\" min=\\""+m.min+"\\" max=\\""+m.max+"\\" step=\\""+step+"\\" value=\\""+vals[k].toFixed(2)+"\\" style=\\"width:76px;text-align:right;\\"> "+m.unit+"</span></div><input type=\\"range\\" id=\\"rng_"+k+"\\" style=\\"width:100%;cursor:pointer;\\" min=\\""+m.min+"\\" max=\\""+m.max+"\\" step=\\""+step+"\\" value=\\""+vals[k]+"\\">";const rng=d.querySelector("#rng_"+k),num=d.querySelector("#num_"+k);rng.oninput=e=>{vals[k]=parseFloat(e.target.value);num.value=vals[k].toFixed(2);calc();};num.oninput=e=>{const v=parseFloat(e.target.value);if(!Number.isNaN(v)){vals[k]=v;rng.value=v;calc();}};sDiv.appendChild(d);});',
    'calc();',
    '<' + '/script></body></html>'
  ];

  const blob = new Blob([parts.join("\n")], { type: "text/html;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "standalone_simulator_iter" + state.meta.iteration + ".html";
  a.click();
  URL.revokeObjectURL(a.href);
}

function renderStage4() {
  const cm = state.stage4.colMap;
  ["X1", "X2", "X3", "Y1", "Y2", "NG"].forEach(k => {
    const el = document.getElementById("mapCol" + k);
    if (el) el.value = cm[k.toLowerCase()] || k;
  });

  const dsTbl = document.getElementById("s4DatasetTable");
  if (dsTbl) {
    dsTbl.innerHTML = '<thead><tr><th>ID</th><th>区分</th><th>X1</th><th>X2</th><th>X3</th><th>実測Y1</th><th>予測Y1</th><th>Y2</th><th>判定</th><th>メモ</th><th>操作</th></tr></thead><tbody>' +
      (state.stage4.dataset.length
        ? state.stage4.dataset.map((d, i) => {
            const pred = predictY1(Number(d.x1), Number(d.x2), Number(d.x3));
            return '<tr>' +
              '<td><strong>' + escapeHtml(d.id) + '</strong></td>' +
              '<td><span class="badge ' + (d.source === "literature" ? "b-info" : "b-ok") + '">' + (d.source === "literature" ? "文献引用" : "自社実験") + '</span></td>' +
              '<td>' + d.x1 + '</td><td>' + d.x2 + '</td><td>' + d.x3 + '</td>' +
              '<td><strong>' + d.y1 + '</strong></td>' +
              '<td>' + pred.toFixed(1) + '</td>' +
              '<td>' + d.y2 + '</td>' +
              '<td><span class="badge ' + (d.isNg ? "b-ng" : "b-ok") + '">' + (d.isNg ? "NG" : "OK") + '</span></td>' +
              '<td>' + escapeHtml(d.note) + '</td>' +
              '<td><button type="button" class="btn-xs btn-danger" onclick="removeDatasetRow(' + i + ')">削除</button></td>' +
            '</tr>';
          }).join("")
        : '<tr><td colspan="11" style="color:var(--muted);">データがありません。CSVファイルを読み込むか、デモを読込んでください。</td></tr>') + '</tbody>';
  }

  renderSimulatorPanel();
  renderParityChartSvg();
}
