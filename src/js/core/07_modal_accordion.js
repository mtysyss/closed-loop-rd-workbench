const sectionManualOpenState = {};

function syncSmartSection(sectionId, hasData, summaryText = "") {
  const el = document.getElementById(sectionId);
  if (!el) return;
  const badgeEl = el.querySelector(".smart-status-badge");
  const summaryEl = el.querySelector(".smart-section-summary");

  if (!hasData) {
    el.classList.add("is-empty");
    el.classList.remove("is-open");
    if (badgeEl) {
      badgeEl.className = "badge b-info smart-status-badge";
      badgeEl.textContent = "＋ 未入力（クリックして入力）";
    }
    if (summaryEl) summaryEl.textContent = "";
  } else {
    el.classList.remove("is-empty");
    const shouldOpen = sectionManualOpenState[sectionId] !== undefined ? sectionManualOpenState[sectionId] : true;
    el.classList.toggle("is-open", shouldOpen);
    if (badgeEl) {
      badgeEl.className = "badge b-ok smart-status-badge";
      badgeEl.textContent = "入力済";
    }
    if (summaryEl) summaryEl.textContent = summaryText ? `— ${summaryText}` : "";
  }
}

function handleSmartSectionClick(sectionId, modalKey) {
  const el = document.getElementById(sectionId);
  if (!el) return;
  if (el.classList.contains("is-empty")) {
    openSectionInputModal(modalKey);
  } else {
    const nextOpen = !el.classList.contains("is-open");
    el.classList.toggle("is-open", nextOpen);
    sectionManualOpenState[sectionId] = nextOpen;
  }
}

function openInputModal({ title, bodyHtml, footHtml }) {
  const titleEl = document.getElementById("globalModalTitle");
  const bodyEl = document.getElementById("globalModalBody");
  const footEl = document.getElementById("globalModalFoot");
  const backdrop = document.getElementById("globalInputModal");
  if (!backdrop) return;
  if (titleEl) titleEl.textContent = title || "データ入力";
  if (bodyEl) bodyEl.innerHTML = bodyHtml || "";
  if (footEl) footEl.innerHTML = footHtml || "";
  backdrop.classList.add("active");
}

function closeInputModal() {
  const backdrop = document.getElementById("globalInputModal");
  if (backdrop) backdrop.classList.remove("active");
}

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeInputModal();
});

function openSectionInputModal(modalKey) {
  // --- Stage 1-1: 一番最初の入力（対象製品・技術分野 ＋ 後工程・使用条件 ＋ AI選択） ---
  if (modalKey === "s1_setup_ai" || modalKey === "s1_req_extract") {
    const cfg = AIBridge.loadConfig();
    openInputModal({
      title: "[S1-1] 対象製品・技術分野 ＆ 後工程・使用条件の入力（AI調査準備）",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:10px;">
          <label>【対象製品・技術分野（一般化名称）】</label>
          <input type="text" id="m_s1Domain" value="${escapeHtml(state.meta.domain || "")}" placeholder="例：熱硬化性コーティング樹脂材料" />
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label>【後工程・使用条件・制約メモ】</label>
          <textarea id="m_s1Post" rows="3" placeholder="例：バーコート塗工後、150℃乾燥炉で硬化し折り曲げ加工を実施">${escapeHtml(state.meta.postProcess || "")}</textarea>
        </div>
        <div class="form-row" style="margin-bottom:10px;">
          <div class="form-group">
            <label>使用する組織アカウントAI</label>
            <select id="m_aiProv" onchange="document.getElementById('m_aiCustomWrap').style.display=this.value==='custom'?'flex':'none'">
              <option value="gemini" ${cfg.provider==='gemini'?'selected':''}>Google Gemini (Workspace / Web)</option>
              <option value="copilot" ${cfg.provider==='copilot'?'selected':''}>Microsoft Copilot (M365 / Web)</option>
              <option value="chatgpt" ${cfg.provider==='chatgpt'?'selected':''}>ChatGPT (Enterprise / Web)</option>
              <option value="custom" ${cfg.provider==='custom'?'selected':''}>社内専用AI / カスタムURL</option>
            </select>
          </div>
          <div class="form-group">
            <label>抽出件数 (Top N)</label>
            <input type="number" id="m_s1TopN" value="${state.meta.topN || 6}" min="2" max="20" style="width:80px;" />
          </div>
        </div>
        <div class="form-group" id="m_aiCustomWrap" style="display:${cfg.provider==='custom'?'flex':'none'};margin-bottom:8px;">
          <label>社内AI / カスタムURL（https://...）</label>
          <input type="url" id="m_aiCustomUrl" value="${escapeHtml(cfg.customUrl || "")}" placeholder="https://ai.internal.example.com/" />
        </div>
        <div style="font-size:11.5px;color:var(--warn-text);background:var(--warn-bg);padding:6px 8px;border-radius:4px;">
          ※ 情報漏洩対策：社外秘の物質名・配合比・顧客名は入力せず、一般化した分野名・後工程条件のみで実行してください。
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" onclick="submitModalS1Setup(false)">保存のみ</button>
        <button type="button" class="btn-primary" onclick="submitModalS1Setup(true)">保存してAI調査プロンプトをコピー＆起動 ↗</button>
      `
    });
    return;
  }

  // --- Stage 1-2: AI調査結果の貼り付けパーサーモーダル ---
  if (modalKey === "s1_paste_ai") {
    openInputModal({
      title: "[S1-2] AI調査結果の貼り付け ＆ 文献・要求候補の展開",
      bodyHtml: `
        <div style="font-size:12px;color:var(--muted);margin-bottom:8px;">
          組織AI（Gemini / Copilot等）が出力した表（Markdown表・CSV・箇条書き）をそのまま貼り付けてください。先行文献と要求事項候補に自動分解して一覧表示します。
        </div>
        <div class="form-group">
          <label>AI回答テキストを貼り付け（Ctrl+V / Cmd+V）</label>
          <textarea id="m_aiPasteArea" rows="9" placeholder="| 優先度 | 出典区分 | 文献・規格例 | 要求事項名 | 評価指標・単位 | 目標値目安・根拠 |&#10;| 5 | 学術論文 | J. Coat. Technol. 2021 | 表面硬度の確保 | 鉛筆硬度指数 | 85±5 pt |"></textarea>
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" class="btn-primary" onclick="submitModalS1PasteAi()">解析して文献・候補一覧に展開</button>
      `
    });
    return;
  }

  // --- Stage 1: 先行文献登録 ---
  if (modalKey === "s1_ref_add") {
    openInputModal({
      title: "先行文献・資料の登録（出典区分＋リファレンスリンク）",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:10px;">
          <label>出典区分</label>
          <select id="m_refCat">
            <option value="学術論文">学術論文</option>
            <option value="特許公報">特許公報</option>
            <option value="評価規格">評価規格</option>
            <option value="手持ち資料">手持ち資料</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label>文献タイトル・公報番号・ファイル名</label>
          <input type="text" id="m_refTitle" placeholder="例：J. Coat. Technol. Res., 2021 / JIS K 5600" />
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label>参照URL（任意・別タブ開く用）</label>
          <input type="url" id="m_refUrl" placeholder="https://..." />
        </div>
        <div style="padding-top:8px;border-top:1px dashed var(--border);">
          <label style="font-size:11.5px;font-weight:600;color:var(--muted);display:block;margin-bottom:4px;">またはローカル資料ファイルを選択して登録</label>
          <input type="file" onchange="uploadReferenceFile(event); closeInputModal();" />
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" class="btn-primary" onclick="submitModalS1Ref()">文献を登録</button>
      `
    });
    return;
  }

  // --- Stage 1: 要求事項の手動追加 ---
  if (modalKey === "s1_req_add") {
    openInputModal({
      title: "要求事項（目的変数 Y）の手動追加",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:10px;">
          <label>要求事項名</label>
          <input type="text" id="m_reqTitle" placeholder="例：表面硬度の確保" />
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label>評価指標・単位</label>
          <input type="text" id="m_reqMetric" placeholder="例：鉛筆硬度指数 [pt]" />
        </div>
        <div class="form-row">
          <div class="form-group"><label>目標値</label><input type="number" step="any" id="m_reqTarget" value="85" style="width:110px;" /></div>
          <div class="form-group"><label>許容幅 (±)</label><input type="number" step="any" id="m_reqTol" value="5" style="width:110px;" /></div>
          <div class="form-group"><label>優先度 (1-5)</label><input type="number" min="1" max="5" id="m_reqPrio" value="5" style="width:80px;" /></div>
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" class="btn-primary" onclick="submitModalS1Req()">要求リストに追加</button>
      `
    });
    return;
  }

  // --- Stage 1: 機能系統図ノード追加 ---
  if (modalKey === "s1_func_add") {
    const parentOpts = [`<option value="">（なし：最上位の主機能として追加）</option>`]
      .concat(state.stage1.funcTree.map(n => `<option value="${escapeHtml(n.id)}">[${escapeHtml(n.id)}] ${escapeHtml(n.title)}</option>`))
      .join("");
    openInputModal({
      title: "[S1-2] 製品機能系統図ノードの追加",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:10px;">
          <label>親機能ノード</label>
          <select id="m_fnParent">${parentOpts}</select>
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label>機能区分</label>
          <select id="m_fnCat">
            <option value="主機能">主機能</option>
            <option value="要求機能" selected>要求機能</option>
            <option value="後工程機能">後工程機能</option>
          </select>
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label>機能タイトル</label>
          <input type="text" id="m_fnTitle" placeholder="例：高密度架橋ネットワークを形成する" />
        </div>
        <div class="form-group">
          <label>詳細説明（ホバー吹き出し表示内容）</label>
          <textarea id="m_fnDesc" rows="2" placeholder="達成基準や後工程との関連メモ"></textarea>
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" class="btn-primary" onclick="submitModalS1Func()">機能ノードを追加</button>
      `
    });
    return;
  }

  // --- Stage 1: 特徴量(X)追加 ---
  if (modalKey === "s1_feat_add") {
    const reqOpts = state.stage1.requirements.map(r => `<option value="${escapeHtml(r.id)}">[${escapeHtml(r.id)}] ${escapeHtml(r.title)}</option>`).join("")
      || `<option value="REQ-1">REQ-1</option>`;
    openInputModal({
      title: "[S1-3] 制御因子・特徴量（X）の追加",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:10px;">
          <label>特徴量（制御因子）名</label>
          <input type="text" id="m_ftName" placeholder="例：架橋剤配合比" />
        </div>
        <div class="form-row" style="margin-bottom:10px;">
          <div class="form-group"><label>単位</label><input type="text" id="m_ftUnit" value="wt%" style="width:80px;" /></div>
          <div class="form-group"><label>探索下限 (Min)</label><input type="number" step="any" id="m_ftMin" value="5" style="width:95px;" /></div>
          <div class="form-group"><label>探索上限 (Max)</label><input type="number" step="any" id="m_ftMax" value="25" style="width:95px;" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>関連要求</label><select id="m_ftReq">${reqOpts}</select></div>
          <div class="form-group"><label>感度(1-5)</label><input type="number" min="1" max="5" id="m_ftImp" value="5" style="width:70px;" /></div>
          <div class="form-group"><label>制御性(1-5)</label><input type="number" min="1" max="5" id="m_ftCtrl" value="4" style="width:70px;" /></div>
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" class="btn-primary" onclick="submitModalS1Feat()">特徴量を追加</button>
      `
    });
    return;
  }

  // --- Stage 2: 理論追加 ---
  if (modalKey === "s2_theory_add") {
    const featOpts = state.stage1.features.map(f => `<option value="${escapeHtml(f.id)}">${escapeHtml(f.id)}: ${escapeHtml(f.name)}</option>`).join("")
      || `<option value="X1">X1</option>`;
    openInputModal({
      title: "[S2-1] 支配理論・物理化学法則の登録",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:10px;">
          <label>理論追加条件（対象特徴量・工程・要求前提メモ）</label>
          <input type="text" id="m_thCond" value="${escapeHtml(state.meta.theoryCondition || "")}" />
        </div>
        <div class="form-row" style="margin-bottom:10px;">
          <div class="form-group"><label>関連特徴量</label><select id="m_thFeat">${featOpts}</select></div>
          <div class="form-group" style="flex:1;"><label>理論・法則名</label><input type="text" id="m_thName" placeholder="例：Arrhenius硬化反応速度式" /></div>
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label>支配方程式・関係式</label>
          <input type="text" id="m_thFormula" placeholder="例：k(T) = A * exp(-Ea / (R * T))" />
        </div>
        <div class="form-row">
          <div class="form-group"><label>成立範囲</label><input type="text" id="m_thRange" placeholder="例：110〜165℃" style="width:160px;" /></div>
          <div class="form-group" style="flex:1;"><label>前提条件・破綻限界メモ</label><input type="text" id="m_thNotes" placeholder="例：高温域で副反応・黄変が競合" /></div>
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" onclick="generateTheoryTemplatesFromFeatures(); closeInputModal();">特徴量から一括ひな型生成</button>
        <button type="button" class="btn-primary" onclick="submitModalS2Theory()">理論を保存</button>
      `
    });
    return;
  }

  // --- Stage 2: FTAトップ事象追加 ---
  if (modalKey === "s2_fta_add") {
    openInputModal({
      title: "[S2-2] FTA トップ事象 / 要因ノードの追加",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:10px;">
          <label>事象・要因ラベル</label>
          <input type="text" id="m_ftaLabel" placeholder="例：表面硬度不足または塗膜クラック発生" />
        </div>
        <div class="form-group">
          <label>補足説明</label>
          <input type="text" id="m_ftaDetail" placeholder="例：トップ事象：顧客要求スペック未達" />
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" onclick="seedFtaFromStage1(); closeInputModal();">Stage 1からひな型自動生成</button>
        <button type="button" class="btn-primary" onclick="submitModalS2Fta()">トップ事象を追加</button>
      `
    });
    return;
  }

  // --- Stage 2: トレードオフ/NG制約設定 ---
  if (modalKey === "s2_history_add") {
    openInputModal({
      title: "[S2-3] トレードオフ副応答 Y2 ＆ NG領域制約の設定",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:10px;">
          <label>トレードオフ副応答 Y2 名称</label>
          <input type="text" id="m_y2Name" value="${escapeHtml(state.stage2.constraints.y2Name || "副反応・粘度指標 Y2")}" />
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label>Y2 許容上限（超過で自動NG判定）</label>
          <input type="number" step="any" id="m_y2Lim" value="${state.stage2.constraints.y2Limit ?? 100}" style="width:130px;" />
        </div>
        <div class="form-group">
          <label>NG境界・物理限界の補足メモ</label>
          <input type="text" id="m_ngDesc" value="${escapeHtml(state.stage2.constraints.ngRuleDesc || "")}" placeholder="例：高温・過剰架橋域で脆性クラック発生" />
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" class="btn-primary" onclick="submitModalS2Constraint()">制約を保存して現在指標を記録</button>
      `
    });
    return;
  }

  // --- Stage 3: 実験モデルY1目標設定 ---
  if (modalKey === "s3_model_edit") {
    const m = state.stage3.model;
    openInputModal({
      title: "[S3-1] 主目的物性 Y1 目標・回帰パラメータ設定",
      bodyHtml: `
        <div class="form-row" style="margin-bottom:10px;">
          <div class="form-group" style="flex:1;"><label>主目的物性 Y1 名称</label><input type="text" id="m_y1Name" value="${escapeHtml(m.y1Name || "")}" /></div>
          <div class="form-group"><label>単位</label><input type="text" id="m_y1Unit" value="${escapeHtml(m.unit || "-")}" style="width:80px;" /></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>目標値</label><input type="number" step="any" id="m_y1Target" value="${m.y1Target ?? 80}" style="width:100px;" /></div>
          <div class="form-group"><label>許容幅 (±)</label><input type="number" step="any" id="m_y1Tol" value="${m.y1Tol ?? 5}" style="width:90px;" /></div>
          <div class="form-group"><label>正則化係数 λ</label><input type="number" step="0.01" id="m_y1Lambda" value="${m.lambda ?? 0.1}" style="width:90px;" /></div>
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" class="btn-primary" onclick="submitModalS3Model()">設定を保存</button>
      `
    });
    return;
  }

  // --- Stage 3: FMEA項目追加 ---
  if (modalKey === "s3_fmea_add") {
    openInputModal({
      title: "[S3-2] FMEA 故障モードの登録",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:10px;">
          <label>故障モード（不具合事象）</label>
          <input type="text" id="m_fmMode" placeholder="例：折り曲げ加工時マイクロクラック" />
        </div>
        <div class="form-group" style="margin-bottom:10px;">
          <label>推定原因・メカニズム</label>
          <input type="text" id="m_fmCause" placeholder="例：過剰架橋による内部応力残留" />
        </div>
        <div class="form-row" style="margin-bottom:10px;">
          <div class="form-group"><label>重大度 S (1-10)</label><input type="number" min="1" max="10" id="m_fmS" value="7" style="width:85px;" /></div>
          <div class="form-group"><label>発生度 O (1-10)</label><input type="number" min="1" max="10" id="m_fmO" value="5" style="width:85px;" /></div>
          <div class="form-group"><label>検出度 D (1-10)</label><input type="number" min="1" max="10" id="m_fmD" value="4" style="width:85px;" /></div>
        </div>
        <div class="form-group">
          <label>推奨アクション・検証方針</label>
          <input type="text" id="m_fmAct" placeholder="例：高架橋・高温境界の実験点追加" />
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" onclick="syncFmeaFromFta(); closeInputModal();">FTAから一括取込</button>
        <button type="button" class="btn-primary" onclick="submitModalS3Fmea()">FMEAに追加</button>
      `
    });
    return;
  }

  // --- Stage 4: CSVアップロード＆列マッピング ---
  if (modalKey === "s4_csv_upload") {
    const cm = state.stage4.colMap;
    openInputModal({
      title: "[S4-1] 自社実験・評価 CSV のアップロード ＆ 列マッピング",
      bodyHtml: `
        <div style="margin-bottom:12px;">
          <div style="font-weight:700;margin-bottom:6px;">1. CSV列名の対応付け（必要に応じて変更）</div>
          <div class="form-row">
            <div class="form-group"><label>X1列</label><input type="text" id="m_colX1" value="${escapeHtml(cm.x1)}" style="width:70px;" /></div>
            <div class="form-group"><label>X2列</label><input type="text" id="m_colX2" value="${escapeHtml(cm.x2)}" style="width:70px;" /></div>
            <div class="form-group"><label>X3列</label><input type="text" id="m_colX3" value="${escapeHtml(cm.x3)}" style="width:70px;" /></div>
            <div class="form-group"><label>Y1列</label><input type="text" id="m_colY1" value="${escapeHtml(cm.y1)}" style="width:70px;" /></div>
            <div class="form-group"><label>Y2列</label><input type="text" id="m_colY2" value="${escapeHtml(cm.y2)}" style="width:70px;" /></div>
            <div class="form-group"><label>NG列</label><input type="text" id="m_colNg" value="${escapeHtml(cm.ng)}" style="width:70px;" /></div>
          </div>
        </div>
        <div style="padding:12px;background:#f0fdfa;border:1px dashed var(--primary);border-radius:6px;">
          <div style="font-weight:700;margin-bottom:6px;">2. CSVファイルを選択して取り込み（自動でリッジ回帰・履歴更新）</div>
          <input type="file" accept=".csv,.txt" onchange="applyModalColMap(); handleStage4CsvUpload(event); closeInputModal();" />
        </div>
      `,
      footHtml: `
        <button type="button" onclick="downloadSampleCsvTemplate()">サンプルCSVひな形保存</button>
        <button type="button" onclick="applyModalColMap(); closeInputModal();">列設定のみ保存して閉じる</button>
      `
    });
    return;
  }

  // --- Stage 6: 実験計画(DoE)生成パラメータ ---
  if (modalKey === "s6_doe_gen") {
    openInputModal({
      title: "[S6-1] 次期実験計画（DoE / 能動学習）条件の設定 ＆ 生成",
      bodyHtml: `
        <div class="form-group" style="margin-bottom:12px;">
          <label>次バッチ実験数 (N)</label>
          <input type="number" id="m_planCount" min="2" max="12" value="${state.stage6.planCount || 4}" style="width:100px;" />
        </div>
        <div class="form-group">
          <label>探索（欠損補完）重み: <strong id="m_expWLbl">${Number(state.stage6.exploreWeight ?? 0.5).toFixed(2)}</strong>（0=最適狙い / 1=欠損補完重視）</label>
          <input type="range" id="m_expW" min="0" max="1" step="0.05" value="${state.stage6.exploreWeight ?? 0.5}" oninput="document.getElementById('m_expWLbl').textContent=Number(this.value).toFixed(2)" />
        </div>
      `,
      footHtml: `
        <button type="button" onclick="closeInputModal()">キャンセル</button>
        <button type="button" class="btn-primary" onclick="submitModalS6Doe()">実験計画＆方針書を生成</button>
      `
    });
    return;
  }
}

// --- モーダル送信ハンドラ群 ---
function submitModalS1Setup(launchAi) {
  const domainVal = (document.getElementById("m_s1Domain")?.value || "").trim();
  const postVal = (document.getElementById("m_s1Post")?.value || "").trim();
  const topNVal = clampInt(document.getElementById("m_s1TopN")?.value || 6, 2, 20);
  const prov = document.getElementById("m_aiProv")?.value || "gemini";
  const cUrl = (document.getElementById("m_aiCustomUrl")?.value || "").trim();

  state.meta.domain = domainVal;
  state.meta.postProcess = postVal;
  state.meta.topN = topNVal;
  AIBridge.saveConfig(prov, cUrl);
  saveState();

  // モーダルが閉じられる前（フォーカスが生きている間）にプロンプト組み立て＆コピーを実行
  let launchPromise = null;
  if (launchAi) {
    launchPromise = launchAiRequirementSearch({ domain: domainVal, postProcess: postVal, topN: topNVal });
  }

  closeInputModal();
  renderStage1();
  if (typeof syncAllSmartSections === "function") syncAllSmartSections();
  return launchPromise;
}

function submitModalS1PasteAi() {
  const raw = document.getElementById("m_aiPasteArea")?.value || "";
  if (!raw.trim()) {
    alert("AIの回答テキストを貼り付けてください。");
    return;
  }
  const res = parseAiInvestigationText(raw);
  saveState();
  closeInputModal();
  renderStage1();
  if (typeof syncAllSmartSections === "function") syncAllSmartSections();
  if (res.addedCands === 0 && res.addedRefs === 0) {
    alert("表または箇条書きの行を検出できませんでした。Markdown表（| で区切られた行）または箇条書き形式で貼り付けてください。");
  }
}

function submitModalS1Ref() {
  const cat = document.getElementById("m_refCat")?.value || "学術論文";
  const title = document.getElementById("m_refTitle")?.value.trim() || "";
  const url = document.getElementById("m_refUrl")?.value.trim() || "";
  if (!title) return;
  state.stage1.references.push({ id: "REF-" + (state.stage1.references.length + 1), category: cat, title, url });
  saveState();
  closeInputModal();
  renderStage1();
}

function submitModalS1Req() {
  const title = document.getElementById("m_reqTitle")?.value.trim();
  if (!title) return;
  state.stage1.requirements.push({
    id: "REQ-" + (state.stage1.requirements.length + 1),
    title,
    metric: document.getElementById("m_reqMetric")?.value.trim() || "評価指標",
    target: parseFloat(document.getElementById("m_reqTarget")?.value) || 80,
    tol: parseFloat(document.getElementById("m_reqTol")?.value) || 5,
    priority: clampInt(document.getElementById("m_reqPrio")?.value || 4, 1, 5)
  });
  saveState();
  closeInputModal();
  renderStage1();
}

function submitModalS1Func() {
  const title = document.getElementById("m_fnTitle")?.value.trim();
  if (!title) return;
  const parentId = document.getElementById("m_fnParent")?.value || null;
  state.stage1.funcTree.push({
    id: "FN-" + (Date.now() % 10000),
    parentId,
    category: document.getElementById("m_fnCat")?.value || (parentId ? "要求機能" : "主機能"),
    autoType: "手動追加",
    title,
    desc: document.getElementById("m_fnDesc")?.value.trim() || ""
  });
  saveState();
  closeInputModal();
  renderStage1();
}

function submitModalS1Feat() {
  const name = document.getElementById("m_ftName")?.value.trim();
  if (!name) return;
  const idx = state.stage1.features.length + 1;
  const imp = clampInt(document.getElementById("m_ftImp")?.value || 4, 1, 5);
  const ctrl = clampInt(document.getElementById("m_ftCtrl")?.value || 4, 1, 5);
  state.stage1.features.push({
    id: "X" + idx, name,
    unit: document.getElementById("m_ftUnit")?.value.trim() || "-",
    min: parseFloat(document.getElementById("m_ftMin")?.value) || 0,
    max: parseFloat(document.getElementById("m_ftMax")?.value) || 100,
    reqId: document.getElementById("m_ftReq")?.value || "",
    impact: imp, controllability: ctrl, cost: 2,
    score: imp * 10 + ctrl * 8,
    selected: true
  });
  saveState();
  closeInputModal();
  renderStage1();
}

function submitModalS2Theory() {
  state.meta.theoryCondition = document.getElementById("m_thCond")?.value.trim() || "";
  const name = document.getElementById("m_thName")?.value.trim();
  if (name) {
    state.stage2.theories.push({
      id: "TH-" + (state.stage2.theories.length + 1),
      featureId: document.getElementById("m_thFeat")?.value || "X1",
      name,
      formula: document.getElementById("m_thFormula")?.value.trim() || "",
      validRange: document.getElementById("m_thRange")?.value.trim() || "標準範囲",
      notes: document.getElementById("m_thNotes")?.value.trim() || ""
    });
  }
  saveState();
  closeInputModal();
  if (state.stage2.theories.length && typeof autoHydrateFromTheory === 'function') { autoHydrateFromTheory(state.stage2.theories[state.stage2.theories.length - 1]); }
  renderStage2();
}

function submitModalS2Fta() {
  const label = document.getElementById("m_ftaLabel")?.value.trim();
  if (!label) return;
  const mode = state.stage2.ftaMode || "function";
  state.stage2.ftaNodes.push({
    id: "FTA-" + (Date.now() % 10000),
    mode,
    parentId: null,
    childGate: "OR",
    label,
    detail: document.getElementById("m_ftaDetail")?.value.trim() || "",
    tag: "",
    verifiedBy: ""
  });
  saveState();
  closeInputModal();
  if (state.stage2.theories.length && typeof autoHydrateFromTheory === 'function') { autoHydrateFromTheory(state.stage2.theories[state.stage2.theories.length - 1]); }
  renderStage2();
}

function submitModalS2Constraint() {
  state.stage2.constraints.y2Name = document.getElementById("m_y2Name")?.value.trim() || "副応答 Y2";
  state.stage2.constraints.y2Limit = parseFloat(document.getElementById("m_y2Lim")?.value) || 100;
  state.stage2.constraints.ngRuleDesc = document.getElementById("m_ngDesc")?.value.trim() || "";
  saveState();
  closeInputModal();
  recordIterationSnapshot();
}

function submitModalS3Model() {
  state.stage3.model.y1Name = document.getElementById("m_y1Name")?.value.trim() || "主目的物性 Y1";
  state.stage3.model.unit = document.getElementById("m_y1Unit")?.value.trim() || "-";
  state.stage3.model.y1Target = parseFloat(document.getElementById("m_y1Target")?.value) || 80;
  state.stage3.model.y1Tol = parseFloat(document.getElementById("m_y1Tol")?.value) || 5;
  state.stage3.model.lambda = Math.max(0.0001, parseFloat(document.getElementById("m_y1Lambda")?.value) || 0.1);
  saveState();
  closeInputModal();
  renderStage3();
}

function submitModalS3Fmea() {
  const mode = document.getElementById("m_fmMode")?.value.trim();
  if (!mode) return;
  const s = clampInt(document.getElementById("m_fmS")?.value || 6, 1, 10);
  const o = clampInt(document.getElementById("m_fmO")?.value || 4, 1, 10);
  const d = clampInt(document.getElementById("m_fmD")?.value || 4, 1, 10);
  state.stage3.fmea.push({
    id: "FM-" + (state.stage3.fmea.length + 1),
    ftaNodeId: "",
    mode,
    effect: "性能低下・後工程不良",
    cause: document.getElementById("m_fmCause")?.value.trim() || "",
    s, o, d, rpn: s * o * d,
    action: document.getElementById("m_fmAct")?.value.trim() || "",
    verifiedBy: ""
  });
  saveState();
  closeInputModal();
  renderStage3();
}

function applyModalColMap() {
  state.stage4.colMap = {
    x1: (document.getElementById("m_colX1")?.value || "X1").trim(),
    x2: (document.getElementById("m_colX2")?.value || "X2").trim(),
    x3: (document.getElementById("m_colX3")?.value || "X3").trim(),
    y1: (document.getElementById("m_colY1")?.value || "Y1").trim(),
    y2: (document.getElementById("m_colY2")?.value || "Y2").trim(),
    ng: (document.getElementById("m_colNg")?.value || "NG").trim()
  };
  saveState();
}

function submitModalS6Doe() {
  const cEl = document.getElementById("planCountInput");
  const wEl = document.getElementById("exploreWeightInput");
  if (cEl) cEl.value = document.getElementById("m_planCount")?.value || 4;
  if (wEl) wEl.value = document.getElementById("m_expW")?.value || 0.5;
  closeInputModal();
  generateExperimentPlan();
}
