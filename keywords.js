(() => {
  const root = typeof window !== "undefined" ? window : globalThis;
  if (root.__AMZN_FONT_CHECKER_KEYWORDS__) return;

  /**
   * Extendable configuration for detecting small-font complaints in reviews.
   * Add new lowercase words or short phrases directly to any array below.
   */
  const CONFIG = {
    searchQueries: ["font", "print"],
    subjects: [
      "font",
      "fonts",
      "print",
      "printing",
      "text",
      "letters",
      "lettering",
      "typeface",
      "typesetting",
      "typography",
      "script",
      "words",
    ],
    sizeModifiers: [
      "small",
      "smaller",
      "smallest",
      "tiny",
      "microscopic",
      "miniscule",
      "minuscule",
      "miniature",
      "compact",
      "cramped",
      "unreadable",
      "illegible",
      "hard to read",
      "difficult to read",
      "strain",
      "straining",
      "squint",
      "squinting",
      "blurry",
      "faint",
      "were larger",
      "were largers",
      "were bigger",
      "was larger",
      "was bigger",
      "be larger",
      "be bigger",
      "bit larger",
      "bit bigger",
      "little larger",
      "little bigger",
      "not large",
      "not very large",
      "not big",
      "not very big",
      "chota",
      "chhota",
    ],
    strongPhrases: [
      "magnifying glass",
      "eye strain",
      "eyestrain",
      "strain my eyes",
      "strains the eyes",
      "hard on the eyes",
      "ant-sized",
      "need glasses to read",
      "poor print quality",
      "bad print quality",
      "font size is poor",
      "font is poor",
    ],
    negations: [
      "not small",
      "isn't small",
      "isnt small",
      "not too small",
      "no issue with font",
      "no problem with font",
      "no issues with font",
      "no problems with font",
      "good font",
      "great font",
      "nice font",
      "large font",
      "big font",
      "decent font",
      "clear font",
      "readable font",
      "comfortable font",
      "good print",
      "clear print",
      "large print",
      "big print",
      "bold print",
      "font is good",
      "font is clear",
      "font is fine",
      "font is decent",
      "font is large",
      "font is big",
      "font is readable",
      "font is comfortable",
      "print is good",
      "print is clear",
      "print is fine",
    ],
    proximityWindow: 8,
  };

  const NEGATION_ADVERBS = new Set(["very", "that", "so", "too", "really", "quite"]);
  const compiledCache = new WeakMap();

  function tokenize(text) {
    if (!text) return [];
    const normalized = String(text)
      .toLowerCase()
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    return normalized ? normalized.split(/\s+/) : [];
  }

  function compileList(list) {
    return (list || [])
      .map((raw) => ({ raw, tokens: tokenize(raw) }))
      .filter((item) => item.tokens.length > 0);
  }

  function getCompiledConfig(config) {
    const signature = [
      config.negations?.length,
      config.strongPhrases?.length,
      config.subjects?.length,
      config.sizeModifiers?.length,
      config.proximityWindow,
    ].join(":");

    const cached = compiledCache.get(config);
    if (cached && cached.signature === signature) {
      return cached;
    }

    const compiled = {
      signature,
      negations: compileList(config.negations),
      strongPhrases: compileList(config.strongPhrases),
      subjects: compileList(config.subjects),
      sizeModifiers: compileList(config.sizeModifiers),
      windowSize:
        typeof config.proximityWindow === "number"
          ? config.proximityWindow
          : CONFIG.proximityWindow,
    };
    compiledCache.set(config, compiled);
    return compiled;
  }

  function findPhrasePositions(tokens, phraseTokens) {
    const positions = [];
    const pLen = phraseTokens.length;
    const limit = tokens.length - pLen;
    if (pLen === 0 || limit < 0) return positions;

    for (let i = 0; i <= limit; i++) {
      let match = true;
      for (let j = 0; j < pLen; j++) {
        if (tokens[i + j] !== phraseTokens[j]) {
          match = false;
          break;
        }
      }
      if (match) positions.push({ start: i, end: i + pLen - 1 });
    }
    return positions;
  }

  function collectHits(tokens, compiledItems) {
    const hits = [];
    for (const item of compiledItems) {
      for (const pos of findPhrasePositions(tokens, item.tokens)) {
        hits.push({ raw: item.raw, start: pos.start, end: pos.end });
      }
    }
    return hits;
  }

  function spanDistance(a, b) {
    if (a.end < b.start) return b.start - a.end;
    if (b.end < a.start) return a.start - b.end;
    return 0;
  }

  function isPrecededByNot(tokens, startIndex) {
    return (
      (startIndex >= 1 && tokens[startIndex - 1] === "not") ||
      (startIndex >= 2 &&
        tokens[startIndex - 2] === "not" &&
        NEGATION_ADVERBS.has(tokens[startIndex - 1]))
    );
  }

  function analyzeText(text, config = CONFIG) {
    if (!text || typeof text !== "string") {
      return { matched: false, reason: null };
    }

    const { negations, strongPhrases, subjects, sizeModifiers, windowSize } =
      getCompiledConfig(config);

    for (const sentence of text.split(/[.!?\n;]+/)) {
      const tokens = tokenize(sentence);
      if (tokens.length === 0) continue;

      const isNegated = negations.some((neg) =>
        findPhrasePositions(tokens, neg.tokens).some((pos) => !isPrecededByNot(tokens, pos.start))
      );
      if (isNegated) continue;

      for (const phrase of strongPhrases) {
        if (findPhrasePositions(tokens, phrase.tokens).length > 0) {
          return { matched: true, reason: phrase.raw };
        }
      }

      const subjectHits = collectHits(tokens, subjects);
      if (subjectHits.length === 0) continue;

      const modifierHits = collectHits(tokens, sizeModifiers);
      if (modifierHits.length === 0) continue;

      for (const subj of subjectHits) {
        for (const mod of modifierHits) {
          if (spanDistance(subj, mod) <= windowSize) {
            return { matched: true, reason: `${subj.raw} + ${mod.raw}` };
          }
        }
      }
    }

    return { matched: false, reason: null };
  }

  function analyzeReviews(reviews, config = CONFIG) {
    let matchCount = 0;
    let totalChecked = 0;

    for (const review of reviews || []) {
      const text = typeof review === "string" ? review : review?.text;
      if (!text || !String(text).trim()) continue;
      totalChecked += 1;
      if (analyzeText(text, config).matched) {
        matchCount += 1;
      }
    }

    return {
      hasSmallFontWarning: matchCount > 0,
      matchCount,
      totalChecked,
    };
  }

  const api = { CONFIG, tokenize, analyzeText, analyzeReviews };

  root.__AMZN_FONT_CHECKER_KEYWORDS__ = api;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
})();
