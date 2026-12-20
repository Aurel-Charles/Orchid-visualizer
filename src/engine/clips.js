// Bliss: your clips (videos, photos, the webcam) and the rotation with the built-in motifs.
import { S } from './state.js';
import { settings, touch } from '../store/settings.js';
import { clipStore } from '../store/live.js';
import { log } from './log.js';
import { readLum } from './screen/picture.js';
import { MOTIFS, motifOn } from './motifs/index.js';
import { onPositions, nextPos, posToItem, itemToPos } from './rotation.js';
import { tempo } from './tempo.js';

// Videos live in the page (tiny, nearly invisible) so Chrome keeps decoding their frames
const bin = document.createElement('div');
bin.style.cssText =
  'position:fixed;left:0;bottom:0;width:2px;height:2px;overflow:hidden;opacity:0.01;pointer-events:none';
document.body.appendChild(bin);

// Default clips (public/clips/, filmed by Aurel; metadata and sound removed). They load from the site,
// so they work on Netlify and with npm run dev, but not in a page opened from disk (Chrome then forbids
// reading their pixels). Unticking or removing one is remembered.
// Each clip gets its own id (the menu list uses it to tell rows apart, even with two files of the same name)
let lastId = 0;
const newId = () => ++lastId;

export const DEFAULT_CLIPS = [
  ['clips/vinyl.mp4', 'Vinyl'],
  ['clips/orchid.mp4', 'Orchid'],
  ['clips/garden.mp4', 'Garden'],
];

// A muted video in the hidden bin: a file (src) or the webcam (srcObject)
function hiddenVideo(props) {
  const v = document.createElement('video');
  Object.assign(v, { muted: true, playsInline: true, ...props });
  v.style.width = '2px';
  v.style.height = '2px';
  bin.appendChild(v);
  return v;
}

function newVideo(src, label) {
  const v = hiddenVideo({ src, loop: true, preload: 'auto' });
  v.onerror = () => log(`! clip ${label} can't be read by Chrome`);
  return v;
}

export function loadDefaultClips() {
  if (location.protocol === 'file:') {
    log('Default clips: only on the website or with npm run dev');
    return;
  }
  const removed = settings.defaultRemoved || [],
    off = settings.defaultOff || [];
  const missing = DEFAULT_CLIPS.filter(
    ([, name]) => !removed.includes(name) && !S.clips.some(c => c.builtin && c.name === name),
  );
  // defaults go first in the list, in their own order
  const added = missing.map(([src, name]) => ({
    id: newId(),
    kind: 'video',
    el: newVideo(src, name),
    name,
    on: !off.includes(name),
    builtin: true,
  }));
  if (!added.length) return;
  const cur = S.clips[S.clipIndex];
  S.clips.splice(0, 0, ...added);
  S.clips.sort((a, b) => (b.builtin ? 1 : 0) - (a.builtin ? 1 : 0));
  S.clipIndex = cur ? S.clips.indexOf(cur) : -1;
  clipStore.bump();
}

export function restoreDefaultClips() {
  settings.defaultRemoved = [];
  touch();
  loadDefaultClips();
}

// remember the default clips you untick or remove
function rememberDefault(c, key, yes) {
  if (!c.builtin) return;
  const set = new Set(settings[key] || []);
  if (yes) set.add(c.name);
  else set.delete(c.name);
  settings[key] = [...set];
  touch();
}

// Add your videos and photos to the list. Returns how many were added (the caller switches to Bliss:
// see addClips in actions.js). Each file gets a blob: URL, freed when the clip is removed.
export function addFiles(list) {
  let added = 0;
  for (const f of list) {
    const isVideo = f.type.startsWith('video/'),
      isImage = f.type.startsWith('image/');
    if (!isVideo && !isImage) continue;
    const url = URL.createObjectURL(f);
    if (isVideo)
      S.clips.push({
        id: newId(),
        kind: 'video',
        el: newVideo(url, `${S.clips.length + 1} (${f.name})`),
        url,
        name: f.name,
        on: true,
      });
    else {
      const im = new Image();
      im.src = url;
      S.clips.push({ id: newId(), kind: 'image', el: im, url, name: f.name, on: true });
    }
    added++;
  }
  clipStore.bump();
  return added;
}

// Let go of a clip's resources: its element, its blob: URL, the webcam's stream
function freeClip(c) {
  if (c.stream) c.stream.getTracks().forEach(tr => tr.stop());
  if (c.kind === 'video') {
    c.el.pause();
    c.el.removeAttribute('src');
    c.el.load();
  } // stops the download / decoding
  c.el.remove && c.el.remove();
  if (c.url) URL.revokeObjectURL(c.url);
}

export const current = () => (S.clipIndex >= 0 ? S.clips[S.clipIndex] : null);
export function stopClip() {
  const c = current();
  if (c && c.kind === 'video') c.el.pause();
} // the webcam keeps running

export const textOn = t => t.on;

// What plays now in Bliss: { kind: 'clip' | 'text' | 'motif', index } or null
export function playing() {
  if (S.clipIndex >= 0) return { kind: 'clip', index: S.clipIndex };
  if (S.textIndex >= 0) return { kind: 'text', index: S.textIndex };
  if (S.genMode >= 0) return { kind: 'motif', index: S.genMode };
  return null;
}

// Is what plays still ticked? (unticked while on screen, it goes at the next chord)
export function playingOn() {
  const p = playing();
  if (!p) return false;
  if (p.kind === 'clip') return !!S.clips[p.index]?.on;
  if (p.kind === 'text') return !!settings.texts[p.index]?.on;
  return motifOn(MOTIFS[p.index]);
}

// One rotation: your ticked clips, then your ticked texts, then the ticked motifs (see rotation.js)
export const playPos = () => itemToPos(playing(), S.clips.length, settings.texts.length);

export function nextClip() {
  stopClip();
  const texts = settings.texts;
  const on = onPositions(
    S.clips.map(c => c.on),
    texts.map(textOn),
    MOTIFS.map(motifOn),
  );
  const item = posToItem(nextPos(on, playPos(), settings.order === 'shuffle'), S.clips.length, texts.length);
  S.clipIndex = item?.kind === 'clip' ? item.index : -1;
  S.textIndex = item?.kind === 'text' ? item.index : -1;
  S.genMode = item?.kind === 'motif' ? item.index : -1;
  if (item?.kind === 'text') S.textStart = tempo.beats; // words count from here (see text/steps.js)
  clipStore.bump();
  const c = current();
  if (c && c.kind === 'video') {
    c.el.currentTime = 0;
    c.el.play().catch(err => log('! play failed: ' + err.message));
  }
}

// Draw the clip into the source picture (cropped to fill it). Returns false if there is nothing to show yet.
export function sampleClip(c) {
  const { GW, GH, srcX } = S,
    el = c.el;
  const isVid = c.kind === 'video' || c.kind === 'cam';
  const w = isVid ? el.videoWidth : el.naturalWidth,
    h = isVid ? el.videoHeight : el.naturalHeight;
  if (!w || !h || (isVid && el.readyState < 2)) {
    // Not ready: if it's the same clip looping back to the start, keep its last image (no black flash);
    // if it's a new clip, stay dark a moment rather than show the previous clip.
    return c === S.lastSampled;
  }
  srcX.fillStyle = '#000';
  srcX.fillRect(0, 0, GW, GH); // never reuse the previous clip's frame
  const s = Math.max(GW / w, GH / h),
    dw = w * s,
    dh = h * s;
  if (c.kind === 'cam' && settings.mirror) srcX.setTransform(-1, 0, 0, 1, GW, 0); // selfie view
  srcX.drawImage(el, (GW - dw) / 2, (GH - dh) / 2, dw, dh);
  srcX.setTransform(1, 0, 0, 1, 0, 0);
  readLum();
  S.lastSampled = c;
  return true;
}

// ---- the list in the menu: tick, remove, remove all

export function tickClip(i, on) {
  const c = S.clips[i];
  if (!c) return;
  c.on = on;
  rememberDefault(c, 'defaultOff', !on);
  if (!on && c === current()) {
    stopClip();
    S.clipShown = false;
  }
  clipStore.bump();
}

export function removeClip(i) {
  const c = S.clips[i];
  if (!c) return;
  if (c.kind === 'cam') {
    setCam(false);
    return;
  }
  rememberDefault(c, 'defaultRemoved', true);
  dropClip(i);
  clipStore.bump();
}

// Take clip i out of the list: the screen goes dark if it was playing, and the index of what plays stays right
function dropClip(i) {
  const c = S.clips[i];
  if (c === current()) {
    stopClip();
    S.clipShown = false;
    S.clipIndex = -1;
  } else if (S.clipIndex > i) S.clipIndex--;
  freeClip(c);
  S.clips.splice(i, 1);
}

export function removeAllClips() {
  S.clips.forEach(c => {
    rememberDefault(c, 'defaultRemoved', true);
    freeClip(c);
  });
  S.clips.length = 0;
  S.clipIndex = -1;
  S.clipShown = false;
  clipStore.bump();
}

export const camOn = () => S.clips.some(c => c.kind === 'cam');

// Webcam On starts the camera and adds it to the clip list; Off stops it (camera light goes off).
// Returns true when the webcam was turned on (the caller switches to Bliss: see toggleCam in actions.js).
export async function setCam(on) {
  const i = S.clips.findIndex(c => c.kind === 'cam');
  if (!on) {
    if (i >= 0) {
      dropClip(i);
      log('Webcam off');
    }
    clipStore.bump();
    return false;
  }
  if (i >= 0) return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 }, audio: false });
    const v = hiddenVideo({ srcObject: stream });
    v.play().catch(() => {});
    S.clips.push({ id: newId(), kind: 'cam', el: v, name: 'Webcam (live)', stream, on: true });
    log('Webcam on');
    clipStore.bump();
    return true;
  } catch (err) {
    log('! webcam refused or not found: ' + err.message);
  }
  clipStore.bump();
  return false;
}
