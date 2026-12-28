chrome.action.onClicked.addListener(async (tab) => {
  if (typeof tab?.id !== "number") return;

  try {
    // Fast path: if scripts are already injected in this tab, toggle/run directly.
    const [{ result: alreadyLoaded } = {}] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => {
        if (!window.__AMZN_FONT_CHECKER__) return false;
        window.__AMZN_FONT_CHECKER__.toggleOrRun();
        return true;
      },
    });

    if (alreadyLoaded) return;

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["keywords.js", "ui.js", "checker.js"],
    });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.__AMZN_FONT_CHECKER__?.toggleOrRun(),
    });
  } catch (err) {
    // Gracefully ignore restricted pages (e.g., chrome://, Chrome Web Store).
    console.debug("[Book Font Checker] Unable to run on this tab:", err?.message || err);
  }
});
