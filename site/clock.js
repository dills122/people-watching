// Everything the page says and shows about the hour. Hours are 0 to 24.
const two = n => String(n).padStart(2, '0'), split = hour => { const m = Math.floor(hour * 60 + 1e-6); return [Math.floor(m / 60) % 24, m % 60] }
export const words = hour => { const [h, m] = split(hour); return `${h % 12 || 12}:${two(m)} ${h < 5 ? h < 1 ? 'at night' : 'in the morning' : h < 12 ? 'in the morning' : h < 17 ? 'in the afternoon' : h < 21 ? 'in the evening' : 'at night'}` }
export const short = hour => { const [h, m] = split(hour); return `${h % 12 || 12}:${two(m)} ${h < 12 ? 'am' : 'pm'}` }
export const fromClock = clock => { const [h, m] = clock.split(':'); return +h + m / 60 }

// The page is light while it is light, and dark when it is dark.
export const light = hour => hour < 5 || hour >= 20.5 ? 'night' : hour < 8 ? 'dawn' : hour < 17 ? 'day' : 'dusk'

// The hours at which each place had its picture taken, and which of them suits an hour best.
export const pictures = ['02:00', '06:30', '08:45', '12:30', '15:30', '17:30', '19:30', '22:00']
export function picture(hour) {
  const away = p => { const d = Math.abs(fromClock(p) - hour); return Math.min(d, 24 - d) }
  return pictures.reduce((best, p) => away(p) < away(best) ? p : best).replace(':', '')
}
const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], months = 'January February March April May June July August September October November December'.split(' ')
export const date = l => `${days[l.weekday]} ${l.date} ${months[l.month - 1]}`
