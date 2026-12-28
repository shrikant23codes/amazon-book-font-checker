(() => {
  if (window.__AMZN_FONT_CHECKER__) return;

  const ui = window.__AMZN_FONT_CHECKER_UI__;
  const keywords = window.__AMZN_FONT_CHECKER_KEYWORDS__;

  const FETCH_TIMEOUT_MS = 6000;
  const ASIN_PATH_RE = /\/(?:dp|gp\/product|product-reviews)\/([A-Z0-9]{10})(?:[/?#]|$)/i;
  const ASIN_VALUE_RE = /^[A-Z0-9]{10}$/i;

  const BOOK_PAGE_SIGNALS = [
    [
      "#wayfinding-breadcrumbs_feature_div",
      /\b(books|kindle store|kindle ebooks|audiobooks|textbooks|literature)\b/i,
    ],
    [
      "#tmmSwatches, #formats, #mediaMatrix",
      /\b(paperback|hardcover|kindle edition|audiobook|audible|mass market)\b/i,
    ],
    [
      "#detailBullets_feature_div, #productDetails_detailBullets_sections1, #rpi-attribute-book_details-publication_date",
      /\b(isbn-10|isbn-13|publisher|paperback|hardcover|print length)\b/i,
    ],
    [
      "#cm_cr-product_info, #product-info",
      /\bformat:\s*(paperback|hardcover|kindle|mass market|audiobook)\b/i,
    ],
  ];

  const REVIEW_TITLE_SELECTOR = '[data-hook="review-title"], [data-hook="reviewTitle"], .review-title';
  const REVIEW_BODY_SELECTOR = [
    '[data-hook="reviewRichContentContainer"]',
    '[data-hook="reviewText"]',
    '[data-hook="reviewTextContainer"]',
    '[data-hook="review-body"]',
    '[data-hook="review-collapsed"]',
    ".review-text-content",
    ".review-text",
  ].join(", ");

  const RESTRICTED_URL_RE = /\/ap\/signin|\/errors\/validateCaptcha/i;
  const RESTRICTED_HTML_RE =
    /validateCaptcha|opfcaptcha|captchacharacters|id="authportal-main-section"|id="auth-fpp-form"|id="ap_email"|name="signIn"|name="password"/i;
  const VALID_REVIEWS_HTML_RE =
    /cm_cr-review_list|cr-filter-info|filterByKeyword|data-hook="review"|cr-empty-review-message|reviews-medley|customer_review|reviewTextContainer|reviewRichContentContainer|localTopReviews|topReviewsSection/i;

  let isRunning = false;

  function isAmazonInHost() {
    return /(^|\.)amazon\.in$/i.test(window.location.hostname);
  }

  function extractAsin() {
    const pathMatch = window.location.pathname.match(ASIN_PATH_RE);
    if (pathMatch) return pathMatch[1].toUpperCase();

    const candidate =
      document.querySelector('input#ASIN, input[name="ASIN"]')?.value ||
      document.querySelector("[data-asin]")?.getAttribute("data-asin");

    return candidate && ASIN_VALUE_RE.test(candidate) ? candidate.toUpperCase() : null;
  }

  function isBookPage() {
    return BOOK_PAGE_SIGNALS.some(([selector, regex]) =>
      regex.test(document.querySelector(selector)?.textContent || "")
    );
  }

  function isKindleOrAudioFormat() {
    const selected = document.querySelector(
      "#tmmSwatches .swatchElement.selected, #tmmSwatches .a-button-selected, #formats .a-button-selected, #mediaMatrix .a-button-selected"
    );
    return /\b(kindle|ebook|audible|audiobook)\b/i.test(selected?.textContent || "");
  }

  function pageIndicatesReviews() {
    for (const el of document.querySelectorAll(
      '#acrCustomerReviewText, [data-hook="total-review-count"], #acrPopover'
    )) {
      if (/[1-9][\d,]*/.test(el.textContent || "")) return true;
    }
    return false;
  }

  function extractNodeText(root) {
    if (!root) return "";
    const parts = [];
    const ownerDoc = root.ownerDocument || document;
    const walker = ownerDoc.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let current;
    while ((current = walker.nextNode())) {
      const parentTag = current.parentNode?.nodeName;
      if (parentTag === "SCRIPT" || parentTag === "STYLE") continue;
      const val = current.nodeValue?.trim();
      if (val) parts.push(val);
    }
    return parts.join(" ").replace(/\s+/g, " ").trim();
  }

  function extractReviewsFromDoc(doc, includeSummary = false) {
    const items = [];
    let nodes = doc.querySelectorAll('[data-hook="review"]');
    if (nodes.length === 0) {
      nodes = doc.querySelectorAll(
        '[data-hook="reviewContainer"], [id^="customer_review-"], [id^="customer_review_foreign-"]'
      );
    }

    for (const node of nodes) {
      const id = node.getAttribute("id") || "";
      const title = extractNodeText(node.querySelector(REVIEW_TITLE_SELECTOR));
      const body = extractNodeText(node.querySelector(REVIEW_BODY_SELECTOR));

      let text = [title, body].filter(Boolean).join(". ");
      if (!text) {
        const clone = node.cloneNode(true);
        clone.querySelectorAll("script, style, button, select, input").forEach((el) => el.remove());
        text = extractNodeText(clone);
      }

      if (text) items.push({ id, text });
    }

    if (includeSummary) {
      const summary = extractNodeText(
        doc.querySelector('[data-hook="cr-insights-widget-summary"], #product-summary')
      );
      if (summary) items.push({ id: "__customers_say__", text: summary });
    }

    return items;
  }

  function buildReviewSearchUrl(asin, query) {
    return `${window.location.origin}/product-reviews/${asin}/ref=cm_cr_arp_d_viewopt_kywd?ie=UTF8&reviewerType=all_reviews&pageNumber=1&filterByKeyword=${encodeURIComponent(
      query
    )}`;
  }

  async function fetchKeywordReviews(asin, query) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const res = await fetch(buildReviewSearchUrl(asin, query), {
        credentials: "include",
        signal: controller.signal,
      });
      if (!res.ok) return { reviews: [], restricted: true, succeeded: false };

      const html = await res.text();
      const isRestricted =
        RESTRICTED_URL_RE.test(res.url || "") ||
        RESTRICTED_HTML_RE.test(html) ||
        !VALID_REVIEWS_HTML_RE.test(html);

      if (isRestricted) {
        return { reviews: [], restricted: true, succeeded: false };
      }

      const doc = new DOMParser().parseFromString(html, "text/html");
      return {
        reviews: extractReviewsFromDoc(doc, false),
        restricted: false,
        succeeded: true,
      };
    } catch {
      return { reviews: [], restricted: true, succeeded: false };
    } finally {
      clearTimeout(timer);
    }
  }

  function deduplicateReviews(reviews) {
    const seen = new Set();
    const unique = [];

    for (const item of reviews) {
      const normalized = item.text.toLowerCase().replace(/\s+/g, " ").trim();
      if (!normalized) continue;
      const key = item.id ? `id:${item.id}` : `txt:${normalized.slice(0, 120)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(item);
    }

    return unique;
  }

  function pluralize(count, singular, plural = `${singular}s`) {
    return `${count} ${count === 1 ? singular : plural}`;
  }

  async function run() {
    if (isRunning) return;
    isRunning = true;

    const url = window.location.href;

    try {
      if (!isAmazonInHost()) {
        ui.show({
          type: "info",
          title: "Amazon.in only",
          body: "Open an Amazon.in book page to check reviews for small font.",
          url,
        });
        return;
      }

      const asin = extractAsin();
      if (!asin || !isBookPage()) {
        ui.show({
          type: "info",
          title: "Not a book page",
          body: "This doesn't look like an Amazon.in book page. Open a book product page and try again.",
          url,
        });
        return;
      }

      ui.show({
        type: "loading",
        title: "Checking reviews…",
        body: "Looking for mentions of small or hard-to-read font.",
        url,
      });

      const note = isKindleOrAudioFormat() ? "Note: Font size is adjustable on Kindle." : "";
      const linkUrl = buildReviewSearchUrl(asin, "font");
      const queries = keywords.CONFIG.searchQueries || ["font", "print"];

      const onPageReviews = extractReviewsFromDoc(document, true);
      const searchResults = await Promise.all(queries.map((q) => fetchKeywordReviews(asin, q)));

      const searchRestricted = searchResults.some((r) => r.restricted);
      const searchSucceeded = searchResults.some((r) => r.succeeded);
      const uniqueReviews = deduplicateReviews([
        ...onPageReviews,
        ...searchResults.flatMap((r) => r.reviews),
      ]);
      const { matchCount, totalChecked } = keywords.analyzeReviews(uniqueReviews);

      const restrictedSuffix = !searchSucceeded && searchRestricted ? " (on-page only)" : "";

      if (matchCount > 0) {
        ui.show({
          type: "warning",
          title: "Small font reported",
          body: "Reviews mention small or hard-to-read font for this book. Please check the reviews before buying.",
          note,
          meta: `${pluralize(matchCount, "mention")} in ${pluralize(totalChecked, "review")}${restrictedSuffix}`,
          linkUrl,
          linkLabel: "Check reviews",
          url,
        });
        return;
      }

      if (totalChecked > 0) {
        ui.show({
          type: "clear",
          title: "No small font issues found",
          body: "No complaints about small font were found in the checked reviews.",
          note,
          meta: `Checked ${pluralize(totalChecked, "review")}${restrictedSuffix}`,
          linkUrl,
          linkLabel: "Search reviews",
          url,
        });
        return;
      }

      if (searchSucceeded) {
        ui.show({
          type: "clear",
          title: "No small font issues found",
          body: "Searched Amazon reviews for font & print — no small font complaints were found.",
          note,
          meta: "0 matching reviews",
          linkUrl,
          linkLabel: "Search reviews",
          url,
        });
        return;
      }

      if (searchRestricted && pageIndicatesReviews()) {
        ui.show({
          type: "info",
          title: "Couldn't load review search",
          body: "Amazon restricted review search (sign-in may be required). Scroll down to the reviews section or open reviews directly to check.",
          linkUrl,
          linkLabel: "Open reviews",
          url,
        });
        return;
      }

      ui.show({
        type: "info",
        title: "No reviews found",
        body: "This book doesn't have any reviews to check yet.",
        linkUrl,
        linkLabel: "Open reviews",
        url,
      });
    } finally {
      isRunning = false;
    }
  }

  function toggleOrRun() {
    if (
      ui.isOpen() &&
      ui.getState()?.url === window.location.href &&
      ui.getState()?.type !== "loading"
    ) {
      ui.close();
      return;
    }
    run();
  }

  window.__AMZN_FONT_CHECKER__ = { run, toggleOrRun };
})();
