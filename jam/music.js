// Plays a scene's music.js, live and without end. The same code plays in a page and into a file (see listen.js).
import { dice } from './people.js'

export const hz = pitch => 440 * 2 ** ((pitch - 69) / 12)
export const chance = (seed, frame) => dice(`${seed}/music/${frame.local.day}/${Math.floor(frame.local.ms / 60_000)}`)

// A room that isn't there: noise that dies away, duller as it goes. dark runs from 0 (tiled hall) to 1 (heavy curtains).
function room(ac, { seconds = 3, dark = .6 } = {}) {
  const n = Math.ceil(ac.sampleRate * seconds), buffer = ac.createBuffer(2, n, ac.sampleRate), soft = ac.sampleRate * .012
  for (const side of [0, 1]) {
    const data = buffer.getChannelData(side); let s = side ? 0x1e3779b9 : 0x2545f491, low = 0
    for (let i = 0; i < n; i++) {
      s ^= s << 13; s ^= s >>> 17; s ^= s << 5
      low += (s / 2147483648 - low) * (.03 + .6 * (1 - dark) * (1 - i / n) ** 2)
      data[i] = low * Math.exp(-6.9 * i / n) * Math.min(1, i / soft)
    }
  }
  return buffer
}

// Seats every voice in the room. note({ voice, when, pitch, seconds, loud, ... }) plays one note.
export function orchestra(ac, music, out) {
  const kit = music.prepare?.(ac), all = ac.createGain(), wet = ac.createConvolver(), ceiling = ac.createWaveShaper(), curve = new Float32Array(4097), seats = {}
  for (let i = 0; i < curve.length; i++) { const x = i / 2048 - 1, a = Math.abs(x); curve[i] = Math.sign(x) * (a < .5 ? a : .5 + .3 * Math.tanh((a - .5) / .3)) } // straight to a half, then it gives
  all.gain.value = music.level ?? 1; ceiling.curve = curve; wet.buffer = room(ac, music.room); wet.connect(all).connect(ceiling).connect(out)
  for (const [name, { pan = 0, room: far = .3, level = 1 }] of Object.entries(music.voices)) {
    const seat = seats[name] = ac.createGain(), place = ac.createStereoPanner(), send = ac.createGain()
    seat.gain.value = level; place.pan.value = pan; send.gain.value = far; seat.connect(place).connect(all); place.connect(send).connect(wet)
  }
  return {
    note({ voice, when, ...note }) { music.voices[voice].play({ ac, to: seats[voice], kit, when: Math.max(when, ac.currentTime), hz: hz(note.pitch), ...note }) },
    close() { ceiling.disconnect(); wet.disconnect() }
  }
}

// frame() is what the painting shows at this moment, so the music can follow the hour and the weather.
export function play(ac, music, { seed, frame, out = ac.destination, fade = 4 }) {
  const volume = ac.createGain(), band = orchestra(ac, music, volume), random = chance(seed, frame()), queue = []
  let next = ac.currentTime + .15, n = 0, last, timer
  const keep = () => {
    const now = ac.currentTime; if (next < now) next = now + .1
    while (next < now + 12) {
      const f = frame(); last = music.phrase({ n: n++, random, frame: f, hour: f.local.hour, last })
      for (const note of last.notes) queue.push({ ...note, when: next + note.at })
      queue.sort((a, b) => a.when - b.when); next += last.seconds
    }
    while (queue.length && queue[0].when < now + 4) { const note = queue.shift(); if (note.when > now - .05) band.note(note) }
  }
  volume.gain.setValueAtTime(0, ac.currentTime); volume.gain.linearRampToValueAtTime(1, ac.currentTime + fade); volume.connect(out)
  keep(); timer = setInterval(keep, 1000)
  return {
    stop(seconds = 2) {
      clearInterval(timer); const now = ac.currentTime; volume.gain.cancelScheduledValues(now); volume.gain.setTargetAtTime(0, now, seconds / 4)
      setTimeout(() => { band.close(); volume.disconnect() }, (seconds + 12) * 1000) // the last notes run out unheard
    }
  }
}
