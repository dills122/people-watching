// Trains. Every destination, track and time in one place, so the board, the clocks and the crowds agree.
const row = (clock, to, track) => { const [h, m] = clock.split(':').map(Number); return { id: clock, min: (h * 60 + m + 1440 - 240) % 1440, clock: `${h % 12 || 12}.${String(m).padStart(2, '0')}`, to, track } }
const list = text => text.trim().split(/\s*\n\s*/).map(l => { const [clock, track, ...to] = l.split(' '); return row(clock, to.join(' '), +track) })
export const WEEKDAY = list(`
  04:35 3 GREYHOLLOW
  05:10 1 PORT MARLEN
  05:40 4 NORTH HAVERLEY
  06:05 2 ELMSWORTH
  06:22 5 WINTERMERE
  06:40 3 CASTLE DRAY
  06:55 1 LAKE MERROW
  07:08 2 ST. ORRIN
  07:20 4 NORTH HAVERLEY
  07:32 3 GREYHOLLOW
  07:41 1 PORT MARLEN
  07:50 5 VALE CROSS
  07:58 2 ELMSWORTH
  08:05 3 CASTLE DRAY
  08:14 2 ELMSWORTH
  08:20 4 NORTH HAVERLEY
  08:25 1 PORT MARLEN
  08:32 3 CASTLE DRAY
  08:40 5 WINTERMERE
  08:44 2 ST. ORRIN
  08:51 1 LAKE MERROW
  08:58 4 ALDERPORT
  09:05 3 GREYHOLLOW
  09:12 5 VALE CROSS
  09:30 2 ELMSWORTH
  09:50 1 PORT MARLEN
  10:15 4 NORTH HAVERLEY
  10:40 3 CASTLE DRAY
  11:00 5 THE LAKELAND
  11:25 2 ST. ORRIN
  11:50 1 PORT MARLEN
  12:10 4 ALDERPORT
  12:35 3 GREYHOLLOW
  13:00 2 ELMSWORTH
  13:25 5 WINTERMERE
  13:55 1 LAKE MERROW
  14:20 4 NORTH HAVERLEY
  14:45 3 CASTLE DRAY
  15:10 2 ST. ORRIN
  15:35 1 PORT MARLEN
  16:00 5 VALE CROSS
  16:20 3 GREYHOLLOW
  16:38 2 ELMSWORTH
  16:52 4 ALDERPORT
  17:05 1 PORT MARLEN
  17:14 3 CASTLE DRAY
  17:22 2 ELMSWORTH
  17:30 4 NORTH HAVERLEY
  17:38 5 WINTERMERE
  17:46 1 LAKE MERROW
  17:55 2 ST. ORRIN
  18:04 3 GREYHOLLOW
  18:12 4 NORTH HAVERLEY
  18:20 1 PORT MARLEN
  18:32 2 ELMSWORTH
  18:45 5 VALE CROSS
  19:00 3 CASTLE DRAY
  19:20 1 LAKE MERROW
  19:45 4 ALDERPORT
  20:10 2 ST. ORRIN
  20:35 5 THE BLUE HERON
  21:00 3 GREYHOLLOW
  21:30 1 PORT MARLEN
  22:00 4 NORTH HAVERLEY
  22:30 2 ELMSWORTH
  23:05 5 WINTERMERE
  23:40 3 CASTLE DRAY
  00:15 1 PORT MARLEN
  01:10 5 MAIL TRAIN
  02:40 4 MAIL TRAIN`)
const keep = new Set(['04:35', '06:05', '07:20', '08:14', '08:40', '09:05', '09:50', '10:15', '11:00', '11:50', '12:35', '13:00', '13:55', '14:45', '15:35', '16:20', '17:05', '17:38', '18:12', '18:45', '19:20', '20:10', '20:35', '21:30', '22:30', '23:05', '00:15', '01:10'])
export const WEEKEND = WEEKDAY.filter(t => keep.has(t.id))
// How long each train stands at its platform before it leaves: long enough to clean it, never while another is still there.
for (const list of [WEEKDAY, WEEKEND]) for (const t of list) { const before = Math.max(-99, ...list.filter(q => q.track === t.track && q.min < t.min).map(q => q.min)); const stay = { '08:14': 17, '08:20': 15, '08:25': 25, '08:32': 16, '08:40': 19, '08:44': 26.6 }[t.id] ?? 13 + t.min * 7 % 15; if (list === WEEKDAY) t.stay = Math.min(stay, t.min - before - 3) }
export const PLACES = [...new Set(WEEKDAY.map(t => t.to))]
export const trains = weekday => weekday === 0 || weekday === 6 ? WEEKEND : WEEKDAY
// `late` holds minutes late by train id. Times are minutes since 04:00.
export const leaves = (t, late = {}) => t.min + (late[t.id] ?? 0)
// Ten rows: a train stays on the board for five minutes after it has gone.
export function board(weekday, minute, late = {}) {
  const today = trains(weekday), rows = today.filter(t => leaves(t, late) + 5 > minute), next = trains((weekday + 1) % 7)
  return [...rows, ...next].slice(0, 10).map(t => ({ ...t, late: rows.includes(t) ? late[t.id] ?? 0 : 0, soon: rows.includes(t) && leaves(t, late) - minute <= 5 && leaves(t, late) - minute >= -1 }))
}
// Is a train standing at this platform? From when it comes in until it leaves.
export const standing = (weekday, minute, track, late = {}) => trains(weekday).some(t => t.track === track && minute >= leaves(t, late) - t.stay && minute < leaves(t, late))
