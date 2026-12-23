// Bliss texts as saved in the settings (settings.texts). Plain data, no screen: every function returns a new
// array, so the settings are never changed in place (set('texts', …) then saves and redraws the menu).
//
//   { id, text, on, display, speed, font, timing, reverse }
//   display: 'auto' | 'fixed' | 'scroll' | 'words' | 'letters'   speed: beats per step (0.25 | 0.5 | 1 | 2 | 4)
//   font: 'stretched' | 'pixel'                      timing: 'beat' (on the beat) | 'chord' (from the chord)
//   reverse: scrolls left to right, words (or letters) go from the last to the first

export const MAX_TEXT = 200;
export const TEXT_DEFAULTS = {
  on: true,
  display: 'auto',
  speed: 1,
  font: 'stretched',
  timing: 'beat',
  reverse: false,
};

// The allowed values of each setting (the first one is the default)
const CHOICES = {
  display: ['auto', 'fixed', 'scroll', 'words', 'letters'],
  speed: [1, 0.25, 0.5, 2, 4],
  font: ['stretched', 'pixel'],
  timing: ['beat', 'chord'],
};

// One line, single spaces, at most 200 characters
export const cleanText = s =>
  String(s ?? '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT);

const nextId = texts => texts.reduce((m, t) => Math.max(m, t.id), 0) + 1;

// Only the known settings, with valid values
function validOptions(opts) {
  const out = {};
  for (const [k, allowed] of Object.entries(CHOICES)) if (allowed.includes(opts[k])) out[k] = opts[k];
  for (const k of ['on', 'reverse']) if (typeof opts[k] === 'boolean') out[k] = opts[k];
  return out;
}

export function addText(texts, s, opts = {}) {
  const text = cleanText(s);
  if (!text) return texts;
  return [...texts, { id: nextId(texts), text, ...TEXT_DEFAULTS, ...validOptions(opts) }];
}

export function updateText(texts, id, patch) {
  const changes = validOptions(patch);
  if ('text' in patch) {
    const text = cleanText(patch.text);
    if (!text) return texts;
    changes.text = text;
  }
  return texts.map(t => (t.id === id ? { ...t, ...changes } : t));
}

export const removeText = (texts, id) => texts.filter(t => t.id !== id);

// What was saved → a clean list: broken entries dropped, missing or invalid settings set to their defaults,
// missing or repeated ids replaced
export function loadTexts(saved) {
  if (!Array.isArray(saved)) return [];
  const out = [];
  for (const t of saved) {
    const text = cleanText(t && typeof t.text === 'string' ? t.text : '');
    if (!text) continue;
    const id = Number.isInteger(t.id) && t.id > 0 && !out.some(o => o.id === t.id) ? t.id : nextId(out);
    out.push({ id, text, ...TEXT_DEFAULTS, ...validOptions(t) });
  }
  return out;
}

// What the menu's editor saves: the words and the display settings, never the tick (ticking a text while its
// editor is open must not be undone by Save)
export const editPatch = ({ text, display, speed, font, timing, reverse }) => ({
  text,
  display,
  speed,
  font,
  timing,
  reverse,
});

// The text a browser with nothing saved starts with: one scrolling line, so the rotation has a text to show
export const DEFAULT_TEXTS = addText([], "Let's ABCDEFG", { display: 'scroll' });

// The texts to start with, from what was saved: the saved list (even empty: a deleted default stays deleted),
// or the default text when nothing was saved yet
export const initialTexts = saved => (saved && 'texts' in saved ? loadTexts(saved.texts) : DEFAULT_TEXTS);
