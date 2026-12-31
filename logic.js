'use strict';
// Small calculations with no screen code, so they can be tested with Node.

const REVIEW_DAYS = [0, 1, 3, 7, 14, 30];

function dayKey(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function splitWords(text) {
  return text.toLowerCase().replace(/[’‘]/g, "'").match(/[\p{L}\p{M}\p{N}']+/gu) || [];
}

// Android often sends the same speech again, each time a little longer. Keep the longest one.
function joinHeard(parts) {
  const kept = [];
  for (const part of parts.map((p) => p.trim()).filter(Boolean)) {
    if (kept.length && part.toLowerCase().startsWith(kept[kept.length - 1].toLowerCase())) kept.pop();
    kept.push(part);
  }
  return kept.join(' ');
}

const CEFR = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

// Scores are the correct answers (of 4) for each level. Study starts at the first level not passed.
function placementLevel(scores) {
  const first = scores.findIndex((score) => score < 3);
  return first < 0 ? 'C2' : CEFR[first];
}

const keepLast = (list = [], value, size = 20) => [...list, value].slice(-size);
const average = (list) => (list.length ? Math.round(list.reduce((sum, n) => sum + n, 0) / list.length) : 0);

// The kinds of mistake that happen most often, biggest first.
function weakAreas(mistakes) {
  const totals = {};
  for (const { category } of mistakes) {
    if (category && category !== 'none') totals[category] = (totals[category] || 0) + 1;
  }
  return Object.entries(totals).sort((a, b) => b[1] - a[1]);
}

// Marks which words of the target sentence were heard, in the same order.
function compareWords(target, said) {
  const a = splitWords(target);
  const b = splitWords(said);
  const len = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
    }
  }
  const words = a.map((word) => ({ word, ok: false }));
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    if (a[i] === b[j]) {
      words[i].ok = true;
      i++;
      j++;
    } else if (len[i + 1][j] >= len[i][j + 1]) i++;
    else j++;
  }
  // Extra words lower the score too.
  const total = Math.max(a.length, b.length);
  const score = total ? Math.round((len[0][0] / total) * 100) : 0;
  return { words, score };
}

// Spaced repetition: a remembered word comes back later each time.
function nextReview(word, remembered, today = new Date()) {
  const box = remembered ? Math.min(word.box + 1, REVIEW_DAYS.length - 1) : 0;
  return { ...word, box, due: dayKey(addDays(today, REVIEW_DAYS[box])) };
}

// Number of days in a row with practice. Today may still be empty.
function streak(stats, today = new Date()) {
  let date = stats[dayKey(today)] ? today : addDays(today, -1);
  let count = 0;
  while (stats[dayKey(date)]) {
    count++;
    date = addDays(date, -1);
  }
  return count;
}

if (typeof module !== 'undefined') module.exports = { dayKey, joinHeard, placementLevel, keepLast, average, weakAreas, compareWords, nextReview, streak };
