const BOX_HEIGHT_STORAGE_KEY = "rd_workbench_box_heights_v1";

function escapeHtml(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function clampInt(v, min, max) {
  return Math.min(max, Math.max(min, parseInt(v, 10) || min));
}

function initResizableScrollBoxes() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(BOX_HEIGHT_STORAGE_KEY) || "{}"); } catch (_) {}

  document.querySelectorAll(".scroll-box[data-box-id]").forEach(box => {
    const id = box.dataset.boxId;
    const defaultH = box.dataset.defaultHeight || "220px";
    box.style.height = saved[id] || defaultH;

    if (!box.dataset.observed) {
      box.dataset.observed = "1";
      const ro = new ResizeObserver(() => {
        if (box.style.height) {
          try {
            const cur = JSON.parse(localStorage.getItem(BOX_HEIGHT_STORAGE_KEY) || "{}");
            cur[id] = box.style.height;
            localStorage.setItem(BOX_HEIGHT_STORAGE_KEY, JSON.stringify(cur));
          } catch (_) {}
        }
      });
      ro.observe(box);
    }
  });
}

function resetScrollBoxHeight(boxId) {
  const box = document.querySelector(`.scroll-box[data-box-id="${boxId}"]`);
  if (!box) return;
  const defaultH = box.dataset.defaultHeight || "220px";
  box.style.height = defaultH;
  try {
    const cur = JSON.parse(localStorage.getItem(BOX_HEIGHT_STORAGE_KEY) || "{}");
    delete cur[boxId];
    localStorage.setItem(BOX_HEIGHT_STORAGE_KEY, JSON.stringify(cur));
  } catch (_) {}
}
