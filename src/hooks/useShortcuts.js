// Keyboard shortcuts, the computer keyboard as a little synth, and dropping files on the page.
//   Enter fullscreen · Space hide everything but the screen · Tab Chord / Bliss · Esc close the menu
//   Letters: a piano, like in a DAW (engine/keyboard.js)
import { useEffect } from 'react';
import { settings, set } from '../store/settings.js';
import { setMode, addClips } from '../engine/actions.js';
import { kbdKeyDown, kbdKeyUp, kbdAllUp, guessLayout } from '../engine/keyboard.js';

export function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}

export default function useShortcuts({ setMenuOpen, setClean, setDragging }) {
  useEffect(() => {
    guessLayout().then(l => {
      if (l) set('kbdLayout', l);
      else if (!settings.kbdLayout) set('kbdLayout', 'qwerty');
    });
    const onKeyDown = e => {
      const tag = e.target.tagName;
      if (
        e.metaKey ||
        e.ctrlKey ||
        tag === 'SELECT' ||
        (tag === 'INPUT' && e.target.type !== 'range' && e.target.type !== 'checkbox')
      )
        return;
      if (e.repeat) {
        if (kbdKeyDown(e)) e.preventDefault();
        return;
      } // a held key repeats: ignore it
      if (e.code === 'Enter') {
        toggleFullscreen();
        return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        setMenuOpen(false);
        setClean(c => !c);
        return;
      }
      if (e.code === 'Tab') {
        e.preventDefault();
        setMode(settings.mode === 'chord' ? 'bliss' : 'chord');
        return;
      }
      if (e.code === 'Escape') {
        setMenuOpen(false);
        return;
      }
      if (kbdKeyDown(e)) e.preventDefault();
    };
    const onKeyUp = e => kbdKeyUp(e);
    const onDragOver = e => {
      e.preventDefault();
      setDragging(true);
    };
    const onDragLeave = e => {
      if (!e.relatedTarget) setDragging(false);
    };
    const onDrop = e => {
      e.preventDefault();
      setDragging(false);
      addClips(e.dataTransfer.files);
    };
    addEventListener('keydown', onKeyDown);
    addEventListener('keyup', onKeyUp);
    addEventListener('blur', kbdAllUp);
    addEventListener('dragover', onDragOver);
    addEventListener('dragleave', onDragLeave);
    addEventListener('drop', onDrop);
    return () => {
      removeEventListener('keydown', onKeyDown);
      removeEventListener('keyup', onKeyUp);
      removeEventListener('blur', kbdAllUp);
      removeEventListener('dragover', onDragOver);
      removeEventListener('dragleave', onDragLeave);
      removeEventListener('drop', onDrop);
    };
  }, [setMenuOpen, setClean, setDragging]); // React's state setters: they never change, so this runs once
}
