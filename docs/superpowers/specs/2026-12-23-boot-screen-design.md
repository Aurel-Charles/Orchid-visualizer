# Boot animation and MIDI hints — short design

Approved by Aurel on 2026-12-23.

## Intent

When the page opens, the screen should come alive like the Orchid does at power-up (reference: a phone video of
the Orchid booting), then tell the person what to do if MIDI isn't working yet.

## What gets built

- **Boot animation**, every time the page opens, drawn in pixels on the screen (so theme, noise and tube apply):
  about 0.4 s dark, then the three-key logo, cut into thin horizontal strips (one Orchid pixel high), slides in
  from the left, each strip a little after the one below it: the bottom settles first while the top trails, so
  it looks bent, and the steps between strips break the thin gaps into dots (about 0.8 s, Aurel's reading of the
  video). The upright logo holds about 1.5 s, then cuts to dark.
  Any note (Orchid, computer keyboard, demo) ends it at once.
- **MIDI hints**, in the 5×7 pixel font, centred, only while the screen has nothing else to show:

  | MIDI state                           | Lines                                                               |
  | ------------------------------------ | ------------------------------------------------------------------- |
  | waiting for the browser's permission | ALLOW MIDI / IN THE BROWSER BAR                                     |
  | permission refused                   | MIDI BLOCKED / ALLOW IT IN THE / SITE SETTINGS                      |
  | no Web MIDI (Safari, Firefox)        | NO WEB MIDI / OPEN IN CHROME                                        |
  | allowed, no input                    | NO MIDI DEVICE / PLUG THE ORCHID / OR PICK ONE IN / SETTINGS / MIDI |
  | listening                            | nothing                                                             |

  A note hides the hint for good; it comes back if the MIDI state changes (Orchid unplugged…).

## Approaches

- **Pixels on the screen (picked):** matches the Orchid's own "Select USB mode" screen and the app's look.
- HTML banner over the page: more readable, but out of the screen's style.

## How

- `src/engine/screen/boot.js`: pure, DOM-free (tested): timeline, logo pixels for a progress, hint lines for a
  MIDI state, and drawing lines of pixel text straight into the luminance buffer.
- `render.js` draws them when nothing else is on screen; `midi.js` records a `state` in `midiStore`.
- Lines are at most 18 characters, so they fit at scale 1 on Coarse (112 px wide).

## Left to the builder

The exact logo proportions and the curve of the sweep (judged by eye against the video).
