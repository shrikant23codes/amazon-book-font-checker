(() => {
  if (window.__AMZN_FONT_CHECKER_UI__) return;

  const HOST_ID = "amzn-font-checker-root";
  const SVG_NS = "http://www.w3.org/2000/svg";

  const ICONS = {
    warning: [
      ["path", { d: "M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" }],
      ["path", { d: "M12 9v4" }],
      ["path", { d: "M12 17h.01" }],
    ],
    clear: [
      ["circle", { cx: "12", cy: "12", r: "9" }],
      ["path", { d: "m8.5 12.5 2.3 2.3 4.7-5.1" }],
    ],
    info: [
      ["circle", { cx: "12", cy: "12", r: "9" }],
      ["path", { d: "M12 16v-4" }],
      ["path", { d: "M12 8h.01" }],
    ],
    close: [
      ["path", { d: "M18 6 6 18" }],
      ["path", { d: "m6 6 12 12" }],
    ],
    external: [
      ["path", { d: "M7 17 17 7" }],
      ["path", { d: "M9 7h8v8" }],
    ],
  };

  const STYLES = `
    :host {
      all: initial;
      position: fixed;
      top: 16px;
      right: 16px;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #18181b;
      -webkit-font-smoothing: antialiased;
    }

    *, *::before, *::after {
      box-sizing: border-box;
    }

    .card {
      width: 320px;
      max-width: calc(100vw - 32px);
      background: #ffffff;
      border: 1px solid rgba(24, 24, 27, 0.08);
      border-radius: 12px;
      padding: 14px 14px 14px 16px;
      box-shadow:
        0 1px 2px rgba(0, 0, 0, 0.04),
        0 8px 24px -4px rgba(0, 0, 0, 0.12),
        0 20px 40px -12px rgba(0, 0, 0, 0.08);
      opacity: 0;
      transform: translateY(-6px) scale(0.97);
      transform-origin: top right;
      transition:
        opacity 180ms cubic-bezier(0.23, 1, 0.32, 1),
        transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
      will-change: opacity, transform;
    }

    .card.is-visible {
      opacity: 1;
      transform: translateY(0) scale(1);
    }

    .card.is-closing {
      opacity: 0;
      transform: translateY(-4px) scale(0.98);
      transition-duration: 140ms;
    }

    .row {
      display: flex;
      align-items: flex-start;
      gap: 11px;
    }

    .badge {
      flex: 0 0 28px;
      width: 28px;
      height: 28px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      margin-top: 1px;
    }

    .badge--warning { background: #fef3c7; color: #b45309; }
    .badge--clear { background: #dcfce7; color: #15803d; }
    .badge--info, .badge--loading { background: #f4f4f5; color: #52525b; }

    .content {
      flex: 1;
      min-width: 0;
    }

    .header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 8px;
    }

    .title {
      margin: 0;
      font-size: 13.5px;
      font-weight: 600;
      line-height: 1.35;
      letter-spacing: -0.01em;
      color: #18181b;
    }

    .close-btn {
      flex: 0 0 26px;
      width: 26px;
      height: 26px;
      margin: -4px -4px -4px 0;
      padding: 0;
      border: none;
      border-radius: 7px;
      background: transparent;
      color: #71717a;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      transition: background-color 120ms ease, color 120ms ease, transform 100ms ease;
    }

    .close-btn:hover { background: #f4f4f5; color: #18181b; }
    .close-btn:active { transform: scale(0.95); }
    .close-btn:focus-visible, .link:focus-visible {
      outline: 2px solid #2563eb;
      outline-offset: 1px;
    }

    .body {
      margin: 4px 0 0;
      font-size: 12.5px;
      line-height: 1.48;
      color: #52525b;
    }

    .note {
      margin: 7px 0 0;
      font-size: 12px;
      line-height: 1.4;
      color: #71717a;
    }

    .footer {
      margin-top: 10px;
      padding-top: 9px;
      border-top: 1px solid rgba(24, 24, 27, 0.06);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .meta {
      font-size: 11.5px;
      line-height: 1.35;
      color: #71717a;
      font-variant-numeric: tabular-nums;
    }

    .link {
      flex-shrink: 0;
      font-size: 12px;
      font-weight: 500;
      color: #18181b;
      text-decoration: none;
      padding: 4px 8px;
      margin: -4px -4px -4px 0;
      border-radius: 6px;
      transition: background-color 120ms ease, color 120ms ease;
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }

    .link--warning { color: #b45309; }
    .link:hover { background: #f4f4f5; }
    .link--warning:hover { background: #fef3c7; }

    .spinner {
      width: 14px;
      height: 14px;
      border: 2px solid #d4d4d8;
      border-top-color: #18181b;
      border-radius: 999px;
      animation: spin 700ms linear infinite;
    }

    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    @media (prefers-reduced-motion: reduce) {
      .card, .close-btn, .link { transition: none; }
      .card { transform: none; }
      .spinner { animation: none; border-top-color: #71717a; }
    }
  `;

  let hostEl = null;
  let cardEl = null;
  let currentState = null;
  let closeTimer = null;
  let keydownHandler = null;

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function createSvg(name, size = 16, strokeWidth = 1.8) {
    const svg = document.createElementNS(SVG_NS, "svg");
    for (const [k, v] of [
      ["width", size],
      ["height", size],
      ["viewBox", "0 0 24 24"],
      ["fill", "none"],
      ["stroke", "currentColor"],
      ["stroke-width", strokeWidth],
      ["stroke-linecap", "round"],
      ["stroke-linejoin", "round"],
      ["aria-hidden", "true"],
    ]) {
      svg.setAttribute(k, String(v));
    }

    for (const [tag, attrs] of ICONS[name] || ICONS.info) {
      const child = document.createElementNS(SVG_NS, tag);
      for (const [k, v] of Object.entries(attrs)) child.setAttribute(k, v);
      svg.appendChild(child);
    }
    return svg;
  }

  function createBadge(type) {
    const badge = el("div", `badge badge--${type}`);
    badge.appendChild(
      type === "loading" ? el("div", "spinner") : createSvg(ICONS[type] ? type : "info")
    );
    return badge;
  }

  function ensureHost() {
    if (hostEl?.isConnected) return;

    document.getElementById(HOST_ID)?.remove();

    hostEl = el("div");
    hostEl.id = HOST_ID;
    hostEl.attachShadow({ mode: "open" });

    cardEl = el("div", "card");
    cardEl.setAttribute("role", "dialog");
    cardEl.setAttribute("aria-live", "polite");

    hostEl.shadowRoot.append(el("style", "", STYLES), cardEl);
    (document.body || document.documentElement).appendChild(hostEl);
  }

  function setEscapeListener(enabled) {
    if (enabled && !keydownHandler) {
      keydownHandler = (e) => {
        if (e.key === "Escape") close();
      };
      window.addEventListener("keydown", keydownHandler, true);
    } else if (!enabled && keydownHandler) {
      window.removeEventListener("keydown", keydownHandler, true);
      keydownHandler = null;
    }
  }

  function renderCard(state) {
    cardEl.textContent = "";
    cardEl.setAttribute("aria-label", state.title || "Book font checker");

    const closeBtn = el("button", "close-btn");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Close");
    closeBtn.appendChild(createSvg("close", 15, 2));
    closeBtn.addEventListener("click", close);

    const header = el("div", "header");
    header.append(el("p", "title", state.title || ""), closeBtn);

    const content = el("div", "content");
    content.appendChild(header);

    if (state.body) content.appendChild(el("p", "body", state.body));
    if (state.note) content.appendChild(el("p", "note", state.note));

    if (state.meta || state.linkUrl) {
      const footer = el("div", "footer");
      footer.appendChild(el("span", "meta", state.meta || ""));

      if (state.linkUrl) {
        const link = el(
          "a",
          state.type === "warning" ? "link link--warning" : "link",
          state.linkLabel || "Check reviews"
        );
        link.href = state.linkUrl;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.appendChild(createSvg("external", 12, 2));
        footer.appendChild(link);
      }
      content.appendChild(footer);
    }

    const row = el("div", "row");
    row.append(createBadge(state.type || "info"), content);
    cardEl.appendChild(row);
  }

  function show(state) {
    if (closeTimer) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }

    const wasVisible = Boolean(hostEl?.isConnected && cardEl?.classList.contains("is-visible"));
    ensureHost();
    currentState = { ...state };
    renderCard(currentState);
    setEscapeListener(true);

    cardEl.classList.remove("is-closing");
    if (wasVisible) {
      cardEl.classList.add("is-visible");
    } else {
      requestAnimationFrame(() => cardEl?.classList.add("is-visible"));
    }
  }

  function close() {
    if (!hostEl || !cardEl) return;
    if (closeTimer) clearTimeout(closeTimer);

    setEscapeListener(false);
    currentState = null;
    cardEl.classList.remove("is-visible");
    cardEl.classList.add("is-closing");

    const hostToRemove = hostEl;
    const removeHost = () => {
      hostToRemove.remove();
      if (hostEl === hostToRemove) {
        hostEl = null;
        cardEl = null;
      }
      closeTimer = null;
    };

    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      removeHost();
    } else {
      closeTimer = setTimeout(removeHost, 150);
    }
  }

  function isOpen() {
    return Boolean(hostEl?.isConnected && currentState);
  }

  function getState() {
    return currentState;
  }

  window.__AMZN_FONT_CHECKER_UI__ = { show, close, isOpen, getState };
})();
