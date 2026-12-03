const AIBridge = {
  STORAGE_KEY: "closed_loop_rd_ai_bridge_v1",
  PROVIDERS: {
    gemini: { label: "Google Gemini", url: "https://gemini.google.com/app" },
    copilot: { label: "Microsoft Copilot", url: "https://m365.cloud.microsoft/chat" },
    chatgpt: { label: "ChatGPT", url: "https://chatgpt.com/" },
    custom: { label: "社内専用AI / カスタムURL", url: "" }
  },
  loadConfig() {
    try {
      return Object.assign({ provider: "gemini", customUrl: "" }, JSON.parse(localStorage.getItem(this.STORAGE_KEY) || "{}"));
    } catch (e) {
      return { provider: "gemini", customUrl: "" };
    }
  },
  saveConfig(provider, customUrl) {
    localStorage.setItem(this.STORAGE_KEY, JSON.stringify({ provider, customUrl }));
  },
  copyTextSync(text) {
    let ok = false;
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.top = "0";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    try {
      ok = document.execCommand("copy");
    } catch (e) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  },
  async launchPrompt(promptText) {
    const cfg = this.loadConfig();
    let targetUrl = this.PROVIDERS[cfg.provider]?.url || "";
    if (cfg.provider === "custom") targetUrl = (cfg.customUrl || "").trim();
    if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
      alert("カスタムAIのURL（https://...）を正しく設定してください。");
      return { copied: false, targetUrl: "", promptText };
    }

    // フォーカスが別タブへ移る前に、同期コピー + Clipboard API の両方で確実にコピーする
    let copied = this.copyTextSync(promptText);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(promptText);
        copied = true;
      } catch (e) {
        // file:// 等で拒否された場合は sync コピーの結果を維持
      }
    }

    window.open(targetUrl, "_blank", "noopener,noreferrer");
    return { copied, targetUrl, promptText };
  }
};
