function computeGridDensity() {
  const f = state.stage1.features;
  const f1 = f[0] || { id: "X1", name: "因子1", unit: "-", min: 0, max: 30 };
  const f2 = f[1] || { id: "X2", name: "因子2", unit: "-", min: 80, max: 200 };
  const gridN = 5;
  const cells = [];

  for (let r = 0; r < gridN; r++) {
    for (let c = 0; c < gridN; c++) {
      const x1Lo = f1.min + (c / gridN) * (f1.max - f1.min);
      const x1Hi = f1.min + ((c + 1) / gridN) * (f1.max - f1.min);
      const x2Lo = f2.min + ((gridN - 1 - r) / gridN) * (f2.max - f2.min);
      const x2Hi = f2.min + ((gridN - r) / gridN) * (f2.max - f2.min);

      const pts = (state.stage4.dataset || []).filter(d =>
        d.x1 >= x1Lo && d.x1 <= x1Hi + 1e-9 && d.x2 >= x2Lo && d.x2 <= x2Hi + 1e-9
      );
      const hasNg = pts.some(p => p.isNg);
      cells.push({
        r, c,
        x1Mid: Number(((x1Lo + x1Hi) / 2).toFixed(2)),
        x2Mid: Number(((x2Lo + x2Hi) / 2).toFixed(1)),
        count: pts.length,
        hasNg
      });
    }
  }
  return { f1, f2, gridN, cells };
}

function renderDensityMapSvg() {
  const box = document.getElementById("s5DensitySvgBox");
  if (!box) return;
  const { f1, f2, gridN, cells } = computeGridDensity();
  const w = 620, h = 240, padL = 75, padB = 34, padT = 20, padR = 20;
  const cellW = (w - padL - padR) / gridN;
  const cellH = (h - padT - padB) / gridN;

  const rects = cells.map(cell => {
    const x = padL + cell.c * cellW;
    const y = padT + cell.r * cellH;
    let fill = "#fef3c7", stroke = "#d97706", dash = "4,3", label = "欠損(0)";
    if (cell.hasNg) {
      fill = "#fee2e2"; stroke = "#dc2626"; dash = ""; label = "NG含む(" + cell.count + ")";
    } else if (cell.count > 0) {
      fill = "#dcfce7"; stroke = "#16a34a"; dash = ""; label = "実績:" + cell.count + "件";
    }
    return '<rect x="' + (x + 2) + '" y="' + (y + 2) + '" width="' + (cellW - 4) + '" height="' + (cellH - 4) + '" rx="4" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.3" stroke-dasharray="' + dash + '" />' +
           '<text x="' + (x + cellW / 2) + '" y="' + (y + cellH / 2 + 4) + '" font-size="11" font-weight="bold" text-anchor="middle" fill="#1e293b">' + label + '</text>';
  }).join("");

  const midX = padL + (w - padL - padR) / 2;
  const midY = padT + (h - padT - padB) / 2;
  box.innerHTML = '<svg class="chart-svg" viewBox="0 0 ' + w + ' ' + h + '">' +
    rects +
    '<text x="' + midX + '" y="' + (h - 8) + '" font-size="11.5" font-weight="bold" text-anchor="middle" fill="#334155">' + escapeHtml(f1.id) + ': ' + escapeHtml(f1.name) + ' (' + f1.min + ' 〜 ' + f1.max + ' ' + escapeHtml(f1.unit) + ')</text>' +
    '<text x="14" y="' + midY + '" font-size="11.5" font-weight="bold" text-anchor="middle" transform="rotate(-90, 14, ' + midY + ')" fill="#334155">' + escapeHtml(f2.id) + ': ' + escapeHtml(f2.name) + '</text>' +
    '</svg>';
}
