// The weather: made up a day ahead in story.js, so that people can plan round it, and read off the clock here.
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, smooth = t => { t = clamp(t); return t * t * (3 - 2 * t) }, r2 = v => Math.round(v * 1000) / 1000
export const sky = () => ({ wet: 0.3, warm: 0, snow: 0, frost: 0, man: 0 })
// S is what the sky remembers from day to day. A spell is [from, to, how hard 0..1, 1 if it is snow].
export function forecast(S, { yearDay, month, rise, set, sat, sun }, random) {
  const season = 8.0 - 9.6 * Math.cos(2 * Math.PI * (yearDay - 18) / 365.25); S.warm = S.warm * 0.7 + (random('warm') - 0.5) * 7.5; S.wet = clamp(S.wet * 0.5 + random('front') * 0.8 - 0.12)
  const temp = season + S.warm, snows = temp < 0.9, spells = [], add = (a, l, k) => { a = r2(a); const b = r2(Math.min(27.8, a + l * (snows ? 1.7 : 1))); if (!spells.length || a > spells.at(-1)[1] + 0.3) spells.push([a, b, r2(k), snows ? 1 : 0]) }
  if (S.wet > 0.76) add(5 + 13 * random('from'), 2.4 + 4.2 * random('how long'), 0.5 + 0.5 * random('how hard')); else if (S.wet > 0.52) { const n = 1 + Math.floor(random('showers') * 2.7), a = 6.5 + 3 * random('first'); for (let i = 0; i < n; i++) add(a + i * (13 / n) + 3.4 * random('shower at ' + i), 0.3 + 0.75 * random('shower for ' + i), 0.35 + 0.65 * random('shower hard ' + i)) }
  // Market days have their luck: it mostly holds off until the stalls are going home.
  const luck = sat && random('market luck') < 0.8, kept = spells.filter(([a, b]) => !(luck && a < 12.4 && b > 6)), dry = !kept.some(([a]) => a < 11), fogs = []
  if (dry && (month >= 9 || month <= 2) && random('fog') < (month >= 10 ? 0.19 : 0.13)) fogs.push([r2(rise - 1.6), r2(sat ? rise + 1.6 : 9 + 3 * random('fog lifts')), r2(0.55 + 0.55 * random('how thick'))]); if ((month >= 11 || month <= 1) && !kept.some(([a, b]) => b > 15) && random('evening fog') < 0.16) fogs.push([r2(set - 0.8), r2(22 + 4 * random('till')), r2(0.45 + 0.4 * random('how thick at night'))])
  const w = { cloud: r2(kept.length ? 0.3 + 0.3 * random('cloud') : 0.12 + 0.46 * random('cloud')), mist: r2(random('mist') ** 2 * 0.6), spells: kept, fogs, temp: r2(temp), wind: r2(clamp(0.14 + 0.44 * random('wind') ** 1.4 + (kept.length ? 0.38 * random('gusts') : 0) + (month >= 10 ? 0.08 : 0))), snow: r2(S.snow) }
  S.snow = coverAt(w, 28); S.frost = temp < 0 ? S.frost + 1 : Math.max(0, S.frost - 2); return w
}
// How much snow lies, 0 to 1, at hour h of that day.
export function coverAt(w, h) { let c = w.snow; for (const [a, b, k, s] of w.spells) if (h > a) c += (Math.min(h, b) - a) * k * (s ? 0.2 : -0.14); return clamp(c - (w.temp > 0.9 ? (w.temp - 0.9) * 0.02 : 0.001) * (h - 4)) }
const during = (list, h, a0, b0) => { let v = 0; for (const [a, b, k = 1] of list) v = Math.max(v, k * smooth((h - a) / a0) * smooth((b - h) / b0)); return v }
export function weatherAt({ local, time, today, yesterday }) {
  const w = today.weather, y = yesterday?.weather ?? w, h = local.hour < 4 ? local.hour + 24 : local.hour, t = time / 1000, early = smooth((h - 4) / 4), falls = w.spells.filter(s => !s[3]), snows = w.spells.filter(s => s[3]), breath = 0.8 + 0.13 * Math.sin(t / 41) + 0.07 * Math.sin(t / 13.7)
  const rain = during(falls, h, 0.02, 0.05) * breath, snowing = during(snows, h, 0.08, 0.1) * breath, near = Math.max(0, ...w.spells.map(([a, b]) => smooth((h - a + 0.8) / 0.7) * smooth((b + 0.55 - h) / 0.5)))
  let wet = 0; for (const [list, d] of [[falls, 0], [y.spells.filter(s => !s[3]), 24]]) for (const [a, b, k] of list) if (h + d > a) wet = Math.max(wet, clamp((Math.min(h + d, b) - a) / 0.16 * (0.5 + k * 0.6)) * Math.exp(-Math.max(0, h + d - b) / 2.3)); const snow = coverAt(w, h); if (w.temp > 0.9) wet = Math.max(wet, 0.5 * clamp(snow * 3)) // thaw
  const fog = during(w.fogs, h, 1.2, 1.4), wind = lerp(y.wind, w.wind, early)
  return { cloud: Math.max(lerp(y.cloud, w.cloud, early), near * 0.97, fog * 0.86), rain, snowing, wet, snow, fog, wind, temp: w.temp, mist: Math.max(w.mist * Math.max(0, 1 - Math.abs(local.hour - 6.8) / 2.6), fog, rain * 0.3, snowing * 0.55), flap: during(falls.map(([a, b]) => [a - 0.004, b + 0.03]), h, 0.012, 0.012) }
}
// What the tree by the bench looks like, and how many of its leaves lie about.
export function season(yearDay) {
  const d = yearDay, tree = d < 104 ? 'tree.bare' : d < 129 ? 'tree.spring' : d < 262 ? 'tree.green' : d < 285 ? 'tree' : d < 295 ? 'tree.fall.0' : d < 305 ? 'tree.fall.1' : d < 314 ? 'tree.fall.2' : d < 324 ? 'tree.fall.3' : 'tree.bare'
  return { tree, leaves: d >= 268 && d < 290 ? 'leaves.1' : d >= 290 && d < 302 ? 'leaves.2' : d >= 302 && d < 336 ? 'leaves.3' : null, falling: d >= 266 && d < 325 ? 1 - Math.abs(d - 298) / 34 : 0 }
}
