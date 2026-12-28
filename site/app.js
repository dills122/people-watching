import { play } from '../jam/music.js'
import { date, fromClock, light, picture, short, words } from './clock.js'
import { find, scenes, slug } from './scenes.js'

const $ = id => document.getElementById(id), body = document.body, still = matchMedia('(prefers-reduced-motion: reduce)'), touch = matchMedia('(pointer: coarse)')
const rates = [[1, 'Real time'], [5, '5 times'], [20, '20 times'], [60, 'A minute a second'], [300, '5 minutes a second'], [1200, '20 minutes a second']]
const home = 'People Watching'
let open, run = 0

// ---- Music: off until asked for, then remembered. It plays on while the page is out of sight.
// It starts low, about half as loud as it was written: it's there to be left on. The slider follows the ear, so half way sounds half as loud as all the way.
const LOW = 35, gain = v => 1.8 * (v / 100) ** 1.66
let sound, master, tune, wanted = false, since = 0, volume = LOW
try { wanted = localStorage.getItem('music') === 'on'; const v = localStorage.getItem('volume'); if (v > 0 && v <= 100) volume = +v } catch {}
const keep = (name, value) => { try { localStorage.setItem(name, value) } catch {} }
function wake() { // browsers only allow sound after a click or a key
  if (!wanted) return
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch {} // or an iPhone's silent switch mutes it
  if (!sound) { sound = new AudioContext({ latencyHint: 'playback' }); master = sound.createGain(); master.gain.value = gain(volume); master.connect(sound.destination); since = performance.now(); sound.onstatechange = () => { if (heard()) since = performance.now(); listen() } }
  if (sound.state !== 'running') sound.resume().catch(() => {}); listen()
}
const heard = () => wanted && sound?.state === 'running'
function listen() {
  const music = open?.music; $('music').hidden = $('loud').hidden = !music; $('music').setAttribute('aria-pressed', heard())
  $('volume').value = volume; $('volume').setAttribute('aria-valuetext', `${volume}%`)
  if (tune && (!wanted || tune.music !== music)) { const old = tune; tune = undefined; old.stop(); setTimeout(() => { if (!tune) sound.suspend() }, 15_000) }
  if (wanted && music && sound && !tune) { sound.resume().catch(() => {}); tune = { music, ...play(sound, music, { seed: open.scene.id, frame: open.frame, out: master }) } }
  body.dataset.music = tune ? open.scene.id : ''
}
$('music').onclick = () => { // on a later visit the same tap that wakes the sound may land here: it means on, not off
  wanted = !(heard() && performance.now() - since > 500); keep('music', wanted ? 'on' : 'off'); if (wanted && !volume) set(LOW)
  listen()
}
function set(v) { volume = v; if (v) keep('volume', v); master?.gain.setTargetAtTime(gain(v), sound.currentTime, .05) }
$('volume').oninput = () => { set(+$('volume').value); wanted = volume > 0; keep('music', wanted ? 'on' : 'off'); wake(); listen() } // all the way down is off, and moving it up is on
for (const kind of ['click', 'touchend', 'keydown']) addEventListener(kind, wake)
document.addEventListener('visibilitychange', () => { if (!document.hidden && tune) sound.resume().catch(() => {}) })

// ---- The front page: the hour, and each place as it looks about now
let shown
function front() {
  const now = new Date(), hour = now.getHours() + now.getMinutes() / 60, said = `It’s ${words(hour)}.`
  if (said !== shown) $('hour').textContent = shown = said
  if (!$('home').hidden) body.dataset.light = light(hour)
  for (const img of document.querySelectorAll('#wall img')) { const src = `pictures/${img.dataset.id}-${picture(hour)}.jpg`; if (img.getAttribute('src') !== src) img.src = src }
}
front(); setInterval(front, 1000)

// ---- Which painting, if any
function route() {
  const found = find(location.hash)
  if (!found) {
    const from = open?.scene; run++; open?.close(); open = undefined; listen(); $('painting').hidden = true; $('home').hidden = false; document.title = home; front()
    if (location.hash === '#about') $('about').scrollIntoView(); else if (from) document.querySelector(`#wall a[href="#${from.slug}"]`)?.focus()
    return
  }
  if (open?.scene === found.scene) return open.go?.(found.moment)
  show(found)
}
async function show({ scene, moment }) {
  const mine = ++run, i = scenes.indexOf(scene), other = n => scenes[(i + n + scenes.length) % scenes.length]
  open?.close(); open = { scene, close() {} }; listen()
  $('home').hidden = true; $('painting').hidden = false; document.title = `${scene.title} · ${home}`; scrollTo(0, 0)
  $('title').innerHTML = `${scene.title}<small>${scene.place}</small>`; $('title').focus({ preventScroll: true }); $('clock').textContent = ''; body.dataset.light = light(new Date().getHours())
  for (const [id, n, arrow] of [['before', -1, '←'], ['after', 1, '→']]) { $(id).href = '#' + other(n).slug; $(id).textContent = arrow; $(id).title = other(n).title; $(id).setAttribute('aria-label', (n < 0 ? 'Previous: ' : 'Next: ') + other(n).title) }
  shut(false); $('note').textContent = `Opening ${scene.title.replace(/^The/, 'the')}…`; $('hint').hidden = true
  try {
    const file = `./paintings/${scene.id}.js`, entry = await import(file)
    if (mine === run) await start(scene, moment, entry, mine)
  } catch (error) {
    if (mine !== run) return
    console.error(error); $('note').textContent = document.createElement('canvas').getContext('webgl2') ? 'This painting couldn’t start. Reload the page to try again.' : 'This painting needs WebGL 2, and it’s turned off or missing in this browser.'
  }
}

// ---- One painting, running
async function start(scene, moment, entry, mine) {
  const control = new AbortController(), { signal } = control, view = $('view'), canvas = document.createElement('canvas'); view.replaceChildren(canvas)
  canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', scene.alt)
  // `held` is a private time that began at a chosen instant. Without it the painting follows the real clock.
  let world = entry.build(), rate = 1, held, last, pending, painting, told, box = ''
  const time = () => held ? Math.floor(held.from + (performance.now() - held.anchor) * rate) : entry.now()
  const pace = n => { rate = rates[n][0]; $('speed').value = n; $('rate').textContent = rates[n][1]; $('speed').setAttribute('aria-valuetext', rates[n][1]) }
  const mark = name => { $('now').setAttribute('aria-pressed', !held); for (const b of document.querySelectorAll('.moments button')) b.setAttribute('aria-pressed', !!held && b.dataset.name === name); open.at = held && name }
  const go = to => {
    world = entry.build(); held = undefined; pace(0)
    if (to) { const from = entry.at(to.day ?? entry.local(entry.now()).day, to.clock); world.at(from); held = { from, anchor: performance.now() } }
    last = undefined; mark(to?.name)
  }
  const close = () => { control.abort(); cancelAnimationFrame(pending); painting?.dispose(); canvas.remove() }
  Object.assign(open, { go, close }); go(moment)
  try { painting = await entry.mount(canvas, signal, { asset: name => `paintings/${scene.id}/${name}` }) } catch (error) { control.abort(); canvas.remove(); throw error }
  if (mine !== run) return close()

  const tell = t => {
    const l = entry.local(t), text = `${date(entry.local(t + 4 * 3600_000))}, ${short(l.hour)}` // a story day runs from four to four
    if (text !== told) { $('clock').textContent = told = text; body.dataset.light = light(l.hour) }
  }
  const tick = stamp => {
    if (document.hidden || signal.aborted) return
    if (last === undefined || stamp - last >= 1000 / 60 - 2) { const t = time(); painting.draw(world.at(t)); last = stamp; tell(t) }
    pending = requestAnimationFrame(tick)
  }
  const fit = () => {
    cancelAnimationFrame(pending); const w = view.clientWidth, h = view.clientHeight; if (document.hidden || !w || !h) return
    // In a tall window the whole scene is there, wider than the screen, to be looked along.
    const wide = w / h < 1.1, width = wide ? Math.max(w, Math.round(h * 16 / 9)) : w, was = view.scrollLeft + w / 2, old = canvas.clientWidth
    canvas.style.width = wide ? width + 'px' : ''; view.classList.toggle('wide', wide); view.tabIndex = wide ? 0 : -1
    if (box !== `${wide} ${h}`) { view.scrollLeft = width * (box.startsWith('true') && wide ? was / old : scene.focus) - w / 2; box = `${wide} ${h}` }
    const most = touch.matches ? 3e6 : 6.4e6, dpr = Math.min(devicePixelRatio, 2, Math.sqrt(most / (width * h)))
    painting.resize({ widthCss: width, heightCss: h, dpr }, { renderScale: 1, motion: still.matches ? 'reduced' : 'full' }); last = undefined; tick(performance.now())
  }
  const seen = new ResizeObserver(fit); seen.observe(view); signal.addEventListener('abort', () => seen.disconnect())
  document.addEventListener('visibilitychange', fit, { signal }); still.addEventListener('change', fit, { signal })
  $('speed').addEventListener('input', () => { const from = time(); pace(+$('speed').value); held = { from, anchor: performance.now() }; mark(open.at) }, { signal })
  $('now').addEventListener('click', () => { history.replaceState(null, '', '#' + scene.slug); go(null) }, { signal })

  // Looking along with a mouse. Fingers and trackpads already scroll.
  view.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || !view.classList.contains('wide')) return
    const x = e.clientX, from = view.scrollLeft, done = new AbortController(); view.setPointerCapture(e.pointerId)
    view.addEventListener('pointermove', m => { view.scrollLeft = from - (m.clientX - x) }, { signal: done.signal }); for (const end of ['pointerup', 'pointercancel']) view.addEventListener(end, () => done.abort(), { signal: done.signal })
  }, { signal })

  Object.assign(open, { music: entry.music, frame: () => world.at(time()) }); listen()
  fit(); $('note').textContent = ''; canvas.classList.add('on'); body.dataset.ready = scene.id
  if (view.classList.contains('wide') && !hinted) { $('hint').hidden = false; view.addEventListener('scroll', () => setTimeout(() => { hinted = true; $('hint').hidden = true }, 700), { signal, once: true }) }
}
let hinted = false

// ---- What slides in: other times, and who's who
let opener
function shut(back = true) { $('panel').hidden = true; $('when').setAttribute('aria-expanded', false); $('who').setAttribute('aria-expanded', false); if (back) opener?.focus(); opener = undefined }
function slide(button, title, content) {
  if (button.getAttribute('aria-expanded') === 'true') return shut()
  shut(false); opener = button; button.setAttribute('aria-expanded', true); $('panel-title').textContent = title; $('panel-body').replaceChildren(content); $('panel').hidden = false; $('panel-body').scrollTop = 0; $('panel-title').focus()
}
$('shut').onclick = () => shut()
$('when').onclick = () => {
  const { scene, at } = open, all = document.createElement('div')
  const list = (heading, rows) => {
    const h = document.createElement('h3'), ul = document.createElement('ul'); h.textContent = heading; ul.className = 'moments'; all.append(h, ul)
    for (const [name, clock, line] of rows) {
      const li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.dataset.name = name; b.setAttribute('aria-pressed', at === name); b.append(name)
      for (const text of [short(fromClock(clock)), line]) if (text) { const s = document.createElement('small'); s.textContent = text; b.append(s) }
      b.onclick = () => { history.replaceState(null, '', `#${scene.slug}/${slug(name)}`); route(); if (touch.matches) shut() }
      li.append(b); ul.append(li)
    }
  }
  list('Particular days', scene.days.map(([name, line, , clock]) => [name, clock, line])); list('Any day', scene.times)
  slide($('when'), 'Another time', all)
}
$('who').onclick = async () => {
  const { scene } = open, page = document.createElement('div'); page.textContent = 'One moment…'; slide($('who'), 'Who’s who', page)
  if ($('panel').hidden) return
  try { const answer = await fetch(`paintings/${scene.id}/who.html`); if (!answer.ok) throw new Error(answer.status); page.innerHTML = await answer.text() } catch { page.textContent = 'The list didn’t load. Close this and try again.' }
}
if (document.fullscreenEnabled) { $('full').hidden = false; $('full').onclick = () => $('stage').requestFullscreen() }

addEventListener('keydown', e => {
  if ($('painting').hidden || e.altKey || e.ctrlKey || e.metaKey) return
  if (e.key === 'Escape') { if (!$('panel').hidden) shut(); else if (!document.fullscreenElement) location.hash = '' }
  if (e.key === 'm' && open?.music && !e.target.closest('input')) $('music').click()
  const step = { ArrowLeft: 'before', ArrowRight: 'after' }[e.key]
  if (step && !e.target.closest('input, #view.wide, #panel')) location.hash = $(step).hash
})
addEventListener('hashchange', route); route()
