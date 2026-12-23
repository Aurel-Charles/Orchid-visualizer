// Web MIDI: find Orchid, listen to it, turn its messages into notes.
// Orchid sends chord notes on channel 3, the bass on channel 2, performed notes (arp, strum) on channel 1.
// Its tempo knob sends CC112 on channel 1, the value being the BPM.
import { midiStore } from '../store/live.js';
import { log } from './log.js';
import { noteName } from './chords.js';
import { noteOn, noteOff, allOff } from './notes.js';
import { tempo } from './tempo.js';

let access = null,
  port = null,
  clockSeen = false; // said once in the log when the clock starts arriving (the ticks themselves are never logged)

export function onMessage(e) {
  const st = e.data[0];
  // System real-time: clock (24 per beat), start, stop… They only drive the texts' tempo.
  if (st >= 0xf8) {
    if (st === 0xf8) {
      tempo.tick(e.timeStamp || performance.now());
      if (!clockSeen) log('MIDI clock received: texts can follow it');
      clockSeen = true;
    } else if (st === 0xfa) tempo.start();
    else if (st === 0xfc) tempo.stop();
    return;
  }
  const [, d1, d2] = e.data,
    type = st & 0xf0,
    ch = (st & 0x0f) + 1;
  if (type === 0x90 && d2 > 0) log(`ch${ch} on  ${noteName(d1)}`);
  else if (type === 0x80 || (type === 0x90 && d2 === 0)) log(`ch${ch} off ${noteName(d1)}`);
  else if (type === 0xb0) log(`ch${ch} CC${d1} = ${d2}`);
  if (type === 0x90 && d2 > 0) noteOn(ch, d1, d2);
  else if (type === 0x80 || (type === 0x90 && d2 === 0)) noteOff(ch, d1);
  else if (type === 0xb0 && (d1 === 123 || d1 === 120))
    allOff(); // All notes off / All sound off
  else if (type === 0xb0 && ch === 1 && d1 === 112) tempo.setOrchidBpm(d2); // the Orchid's tempo knob
}

function setStatus(status, short, state) {
  Object.assign(midiStore.value, { status, short, state, connected: state === 'listening' });
  midiStore.bump();
}

// List the inputs and pick Orchid (its USB port, not "Orchid V", the plugin's virtual port)
function fillPorts() {
  const inputs = [...access.inputs.values()],
    prev = midiStore.value.portId;
  midiStore.value.ports = inputs.map(p => ({ id: p.id, name: p.name }));
  const pick =
    inputs.find(p => p.id === prev) ||
    inputs.find(p => /orchid/i.test(p.name) && !/orchid v/i.test(p.name)) ||
    inputs.find(p => /orchid|telepathic/i.test(p.name)) ||
    inputs[0];
  listen(pick ? pick.id : '');
}

export function listen(id) {
  if (port) port.onmidimessage = null;
  port = id ? access.inputs.get(id) : null;
  midiStore.value.portId = id;
  allOff();
  if (port) {
    port.onmidimessage = onMessage;
    setStatus('Listening: ' + port.name, port.name + ' · listening', 'listening');
  } else setStatus('No MIDI input — plug Orchid in (USB-C, Enable USB Data).', 'No MIDI input', 'none');
}

export async function initMidi() {
  if (access) return;
  if (!navigator.requestMIDIAccess) {
    setStatus('No Web MIDI here — open this page in Chrome.', 'Open in Chrome', 'unsupported');
    return;
  }
  try {
    access = await navigator.requestMIDIAccess();
    access.onstatechange = () => fillPorts();
    fillPorts();
  } catch (e) {
    setStatus('MIDI access refused: ' + e.message, 'MIDI refused', 'refused');
  }
}
