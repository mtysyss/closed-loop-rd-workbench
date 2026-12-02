/**
 * 企業向け情報漏洩対策 AIブリッジモジュール
 * - APIキー不要・外部通信ゼロ（connect-src 'none' 準拠）
 * - 組織アカウントでログイン済みのWeb AIを別ウィンドウで起動し、抽象化プロンプトをクリップボードへコピー
 */
const AIBridge = (() => {
  const STORAGE_KEY = "rd_workbench_ai_provider_v1";
  const PROVIDERS = {
    gemini: { label: "Google Gemini (Workspace / Web)", url: "https://gemini.google.com/app" },
    copilot: { label: "Microsoft Copilot (M365 / Web)", url: "https://m365.cloud.microsoft/chat" },
    chatgpt: { label: "ChatGPT (Enterprise / Web)", url: "https://chatgpt.com/" },
    custom: { label: "社内専用AI / カスタムURL", url: "" }
  };

  function loadConfig() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : { provider: "gemini", customUrl: "" };
    } catch (_) {
      return { provider: "gemini", customUrl: "" };
    }
  }

  function saveConfig(provider, customUrl = "") {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ provider, customUrl }));
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {}
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  }

  async function launchPrompt(promptText) {
    const cfg = loadConfig();
    const targetUrl = cfg.provider === "custom" ? cfg.customUrl : (PROVIDERS[cfg.provider]?.url || PROVIDERS.gemini.url);
    const copied = await copyToClipboard(promptText);
    if (targetUrl) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
    }
    return { copied, targetUrl };
  }

  return { PROVIDERS, loadConfig, saveConfig, launchPrompt };
})();
