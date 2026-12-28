import { test } from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { CONFIG, analyzeText, analyzeReviews } = require("../keywords.js");

test("matches direct small-font complaints", () => {
  const cases = [
    "The font is very small and hard to read.",
    "Print quality is okay, but tiny letters make it tiring.",
    "Way too small text for comfortable reading.",
    "The typography is cramped and difficult to read.",
    "Font size is extremely small, had to squint.",
    "I literally needed a magnifying glass to read this book.",
    "Gave me terrible eye strain after 10 pages.",
    "so small font",
    "Font is very small",
    "Font is too small",
  ];

  for (const text of cases) {
    const res = analyzeText(text);
    assert.equal(res.matched, true, `Expected match for: "${text}"`);
    assert.ok(res.reason, `Expected reason for: "${text}"`);
  }
});

test("matches Hinglish small-font complaints", () => {
  const res = analyzeText("Book achhi hai par font bahut chota hai.");
  assert.equal(res.matched, true);

  const res2 = analyzeText("Chhota print, padhne me dikkat hoti hai.");
  assert.equal(res2.matched, true);
});

test("respects negation guards", () => {
  const cases = [
    "The font is not small at all.",
    "Print isn't small, very comfortable to read.",
    "No problem with font size, loved the book.",
    "Good font and crisp pages.",
    "It has a large font and clear print.",
    "The font is fine and easy on the eyes.",
  ];

  for (const text of cases) {
    const res = analyzeText(text);
    assert.equal(res.matched, false, `Expected no match for: "${text}"`);
  }
});

test("rejects unrelated uses of 'small' and multi-sentence separation", () => {
  const cases = [
    "It is a small book you can carry in your pocket.",
    "Arrived with a small tear on the cover.",
    "The font is great. It is a small book.",
    "Nice story with a small twist at the end.",
    "Small packaging damage, nothing major.",
  ];

  for (const text of cases) {
    const res = analyzeText(text);
    assert.equal(res.matched, false, `Expected no match for: "${text}"`);
  }
});

test("handles punctuation and curly apostrophes cleanly", () => {
  assert.equal(analyzeText("Font isn’t small!").matched, false);
  assert.equal(analyzeText("Ant-sized print throughout the chapters.").matched, true);
  assert.equal(analyzeText("").matched, false);
  assert.equal(analyzeText(null).matched, false);
});

test("is easily extendable via custom config", () => {
  const customConfig = {
    ...CONFIG,
    subjects: [...CONFIG.subjects, "fontface"],
    sizeModifiers: [...CONFIG.sizeModifiers, "micro"],
  };

  assert.equal(analyzeText("The fontface is micro.").matched, false);
  assert.equal(analyzeText("The fontface is micro.", customConfig).matched, true);

  // Verify in-place mutation of a cached config object invalidates cache cleanly.
  customConfig.sizeModifiers.push("nanoscopic");
  assert.equal(analyzeText("The fontface is nanoscopic.", customConfig).matched, true);
});

test("analyzeReviews aggregates counts accurately", () => {
  const reviews = [
    { id: "r1", text: "Loved the story. Fast delivery." },
    { id: "r2", text: "The font is way too small." },
    { id: "r3", text: "Font is not small, very readable." },
    { id: "r4", text: "Tiny print gave me eye strain." },
    { id: "r5", text: "   " },
  ];

  const summary = analyzeReviews(reviews);
  assert.deepEqual(summary, {
    hasSmallFontWarning: true,
    matchCount: 2,
    totalChecked: 4,
  });

  const clean = analyzeReviews([{ id: "r1", text: "Great book, good font." }]);
  assert.deepEqual(clean, {
    hasSmallFontWarning: false,
    matchCount: 0,
    totalChecked: 1,
  });
});

test("real-world regression cases from Scale (1780225598)", () => {
  assert.equal(analyzeText("Font too small").matched, true);
  assert.equal(
    analyzeText("wished the fonts and the pictures were largers- thats why 4 stars not the content")
      .matched,
    true
  );
  assert.equal(
    analyzeText(
      "461 pages and not very large print so there is a ton of information in this book."
    ).matched,
    true
  );
  assert.equal(
    analyzeText(
      "The printing on this book is very poorly done. Seems like the ink was in poor quantity while printing"
    ).matched,
    false
  );
  assert.equal(analyzeText("It has large print and clear font.").matched, false);
});
