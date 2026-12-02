function createDemoPresetState() {
  const s = createEmptyState();
  s.meta = {
    projectName: "高耐熱・低粘度コーティング樹脂の処方・硬化プロセス開発（架空デモ）",
    domain: "熱硬化性アクリル-ウレタン系コーティング材料",
    postProcess: "バーコート塗工後、150℃熱風乾燥炉で硬化し、基材折り曲げ加工を実施",
    requirementsConfirmed: true,
    theoryCondition: "Arrhenius硬化速度論およびFlory-Foxガラス転移温度則を適用。160℃超で黄変・クラック発生制約あり。",
    iteration: 2, activeStage: 1
  };
  s.stage1.references = [
    { id: "REF-1", category: "学術論文", title: "Kinetics of Thermal Crosslinking in Acrylic-Urethane Coatings (J. Coat. Technol. Res., 2021)", url: "https://scholar.google.com/" },
    { id: "REF-2", category: "評価規格", title: "JIS K 5600-5-4 塗料一般試験方法－引っかき硬度（鉛筆法）", url: "https://www.jisc.go.jp/" }
  ];
  s.stage1.requirements = [
    { id: "REQ-1", title: "表面硬度の確保", metric: "鉛筆硬度指数", target: 85, tol: 5, priority: 5 },
    { id: "REQ-2", title: "塗工適性（低粘度維持）", metric: "塗工時粘度 [mPa・s]", target: 350, tol: 50, priority: 4 }
  ];
  s.stage1.funcTree = [
    { id: "FN-1", parentId: null, category: "主機能", autoType: "自動生成", title: "基材表面を保護し外観を維持する", desc: "外部からの機械的擦傷および熱履歴に対して塗膜欠陥を生じさせない。" },
    { id: "FN-2", parentId: "FN-1", category: "要求機能", autoType: "自動生成", title: "高密度架橋ネットワークを形成する", desc: "硬化反応率を高め表面硬度（Y1）を目標域に到達させる。" },
    { id: "FN-3", parentId: "FN-1", category: "後工程機能", autoType: "自動生成", title: "均一膜厚でレベリング塗工できる", desc: "塗工時の剪断粘度を抑え、はじき・ムラなく平滑成膜する。" }
  ];
  s.stage1.features = [
    { id: "X1", name: "架橋剤配合比", unit: "wt%", min: 5, max: 25, reqId: "REQ-1", impact: 5, controllability: 5, cost: 2, score: 92, selected: true },
    { id: "X2", name: "硬化焼付温度", unit: "℃", min: 110, max: 170, reqId: "REQ-1", impact: 5, controllability: 4, cost: 2, score: 88, selected: true },
    { id: "X3", name: "硬化触媒添加量", unit: "wt%", min: 0.1, max: 1.5, reqId: "REQ-2", impact: 4, controllability: 4, cost: 3, score: 79, selected: true }
  ];
  s.stage2.theories = [
    { id: "TH-1", featureId: "X2", name: "Arrhenius硬化反応速度式", formula: "k(T) = A * exp(-Ea / (R * T))", validRange: "110〜165℃", notes: "高温域では副反応による着色・脆化が競合する" },
    { id: "TH-2", featureId: "X1", name: "Flory-Fox式（架橋密度とTg相関）", formula: "1/Tg = w1/Tg1 + w2/Tg2 + K*rho_x", validRange: "架橋剤 5〜22 wt%", notes: "過剰架橋で折り曲げ時のクラックリスク増大" }
  ];
  s.stage2.ftaNodes = [
    { id: "FTA-1", mode: "function", parentId: null, gate: "OR", label: "表面硬度不足または塗膜クラック発生", detail: "トップ事象：顧客要求スペック未達", tag: "", verifiedBy: "" },
    { id: "FTA-2", mode: "function", parentId: "FTA-1", gate: "AND", label: "高温・高架橋領域での脆性破壊", detail: "X1>20wt% かつ X2>155℃ でのデータ不足", tag: "data_gap", verifiedBy: "RUN-1" },
    { id: "FTA-3", mode: "function", parentId: "FTA-1", gate: "OR", label: "低温短時間硬化での架橋未達", detail: "触媒活性の立ち上がり機構の精密同定が必要", tag: "theory_gap", verifiedBy: "EXP-02" }
  ];
  s.stage2.history = [
    { iteration: 1, rmse: 8.4, maxRpn: 240, passRate: 50, note: "公知理論初期モデル" },
    { iteration: 2, rmse: 4.1, maxRpn: 168, passRate: 75, note: "初回ラボ6点CSV反映" }
  ];
  s.stage3.model = { y1Name: "表面硬度指数 Y1", unit: "pt", y1Target: 85, y1Tol: 5, lambda: 0.1, coeffs: [32.0, 1.45, 0.22, 6.5, -0.02, -0.0004, 0.003] };
  s.stage3.fmea = [
    { id: "FM-1", ftaNodeId: "FTA-2", mode: "折り曲げ加工時マイクロクラック", effect: "外観不良・密着低下", cause: "過剰架橋による内部応力残留", s: 8, o: 5, d: 4, rpn: 160, action: "高架橋・高温境界の実験点追加", verifiedBy: "RUN-1" },
    { id: "FM-2", ftaNodeId: "FTA-3", mode: "表面タック残留（硬化不足）", effect: "耐擦傷性未達", cause: "低温域での触媒活性不足", s: 7, o: 4, d: 3, rpn: 84, action: "触媒量水準の感度検証", verifiedBy: "EXP-02" }
  ];
  s.stage4.dataset = [
    { id: "LIT-01", source: "literature", x1: 10, x2: 120, x3: 0.3, y1: 68.5, y2: 42, isNg: false, note: "文献参照点1" },
    { id: "LIT-02", source: "literature", x1: 18, x2: 150, x3: 0.8, y1: 86.2, y2: 78, isNg: false, note: "文献参照点2" },
    { id: "EXP-01", source: "internal", x1: 12, x2: 135, x3: 0.5, y1: 76.0, y2: 55, isNg: false, note: "自社ラボ試作1" },
    { id: "EXP-02", source: "internal", x1: 16, x2: 145, x3: 0.9, y1: 84.8, y2: 72, isNg: false, note: "自社ラボ試作2" },
    { id: "EXP-03", source: "internal", x1: 22, x2: 165, x3: 1.2, y1: 91.0, y2: 112, isNg: true, note: "高温過架橋NG" }
  ];
  s.stage4.simInputs = { x1: 16, x2: 145, x3: 0.8 };
  return s;
}
