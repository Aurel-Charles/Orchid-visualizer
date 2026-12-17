// Keyboard shortcuts, the computer keyboard as a little synth, and dropping files on the page.
//   Enter fullscreen · Space hide everything but the screen · Tab Chord / Bliss · Esc close the menu
//   A W S E D F T G Y H U J K: major chords from C (Shift: minor)
import { useEffect } from 'react';
import { settings } from '../store/settings.js';
import { setMode } from '../engine/actions.js';
import { noteOn, noteOff } from '../engine/notes.js';
import { addFiles } from '../engine/clips.js';

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen();
}

const QWERTY = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9, u: 10, j: 11, k: 12 };

export default function useShortcuts({ setMenuOpen, setClean, setDragging }) {
  useEffect(() => {
    const down = new Map();                       // key held → the notes it plays
    const onKeyDown = e => {
      const tag = e.target.tagName;
      if (e.repeat || e.metaKey || e.ctrlKey || tag === 'SELECT' || (tag === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox')) return;
      if (e.code === 'Enter') { toggleFullscreen(); return; }
      if (e.code === 'Space') { e.preventDefault(); setMenuOpen(false); setClean(c => !c); return; }
      if (e.code === 'Tab') { e.preventDefault(); setMode(settings.mode === 'chord' ? 'bliss' : 'chord'); return; }
      if (e.code === 'Escape') { setMenuOpen(false); return; }
      const k = e.key.toLowerCase();
      if (k in QWERTY) {
        const r = 60 + QWERTY[k], notes = [r, r + (e.shiftKey ? 3 : 4), r + 7];
        down.set(k, notes); notes.forEach(n => noteOn(3, n, 100));
      }
    };
    const onKeyUp = e => {
      const k = e.key.toLowerCase(), notes = down.get(k); if (!notes) return;
      down.delete(k); notes.forEach(n => noteOff(3, n));
    };
    const onDragOver = e => { e.preventDefault(); setDragging(true); };
    const onDragLeave = e => { if (!e.relatedTarget) setDragging(false); };
    const onDrop = e => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); };
    addEventListener('keydown', onKeyDown); addEventListener('keyup', onKeyUp);
    addEventListener('dragover', onDragOver); addEventListener('dragleave', onDragLeave); addEventListener('drop', onDrop);
    return () => {
      removeEventListener('keydown', onKeyDown); removeEventListener('keyup', onKeyUp);
      removeEventListener('dragover', onDragOver); removeEventListener('dragleave', onDragLeave); removeEventListener('drop', onDrop);
    };
  }, []);
}
