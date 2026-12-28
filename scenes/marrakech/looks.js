// What people wear. A look follows from a number, so the same passer-by is dressed the same for as long as you watch.
import { density, lerp } from './light.js'
const WHITE = '#e8e3da'
const SKIN = ['#b9794f', '#a5663f', '#c68a5c', '#8d5636', '#6f4530', '#b98058']
const ROBES = ['#efe6d6', '#e8e3da', '#f0e2c6', '#ece0cc', '#f2e8d8', '#e6d4b4', '#8a5a3c', '#a9764c', '#6d6f86', '#4a5a8e', '#c08d4a', '#a04c34', '#5f6b52', '#4e362f', '#94606c', '#d8c39c', '#cbb893', '#7d7468', '#b0643a', '#c9a25e', '#9a5a44', '#d2b07a', '#5a6a52', '#6a4a5e', '#e4dccc', '#7a6a78', '#5a463e', '#e0d2b8']
const WOMEN = [WHITE, WHITE, '#f0e2c6', '#e2d2b4', '#e7d9bd', '#8f7f92', '#6a5a78', '#c99a72', '#55598c', '#b98a8a']
const KIDS = ['#d08a3c', '#6d6f96', '#a9502f', '#5a6a8c', '#b0523a', '#7f8a5a', '#c9a25e', '#8d9ab6']
const TURBANS = [WHITE, WHITE, '#e2cfa8', '#d9b56a', '#dcdce4', '#c98a4a'], CAPS = [WHITE, '#a9573e', '#5a6a8c', '#3f4a5a'], SLIPPERS = ['#d9a53c', '#c9b48a', '#6a4632', '#e6dcc4']
const TINT = ['#c8743e', '#5b5fa0', '#e0b060', '#8a4a55']
const known = new Map(), od = c => { if (!known.has(c)) known.set(c, density(c)); return known.get(c) }
const vary = (c, a, b) => { const x = od(c), y = od(TINT[Math.floor(a * 4)]); return x.map((v, i) => lerp(v, y[i], b * .22)) }
const pick = (list, r) => list[Math.floor(r * list.length) % list.length]
// a cheap run of numbers from one
const run = seed => { let a = (seed * 4294967296) >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }

const PALE = ['#efe6d6', '#f0e2c6', '#e8e3da', '#ecdcbc', '#f2e8d8', '#e0cfa8', '#d9e0e6']
export function dress(seed, who, winter = 0, pale = false) {
  const r = run(seed), a = r(), kind = who ?? (a < .68 ? 'man' : a < .87 ? 'woman' : a < .94 ? 'boy' : 'girl'), skin = od(pick(SKIN, r()))
  if (kind === 'woman') { const c = vary(pick(WOMEN, r()), r(), r() * .6); return { kind, ht: lerp(1.52, 1.66, r()), body: 'haik', head: r() < .5 ? 'haik' : 'veil', robe: c, hat: c, skin, sleeve: 'wide', leg: 'leg', legs: skin, shoe: od(pick(SLIPPERS, r())), stripe: 0 } }
  if (kind === 'boy') return { kind, ht: lerp(1.08, 1.4, r()), body: 'tunic', head: r() < .45 ? 'bare' : 'boycap', robe: vary(pick(KIDS, r()), r(), r()), hat: od(pick(CAPS, r())), skin, sleeve: 'bare', leg: 'leg', legs: skin, shoe: od(pick(SLIPPERS, r())), stripe: r() < .2 ? .7 : 0, second: od('#f0e6d2') }
  if (kind === 'girl') return { kind, ht: lerp(1.0, 1.34, r()), body: 'dress', head: 'girl', robe: vary(pick(['#d07a3c', '#b5563c', '#7a5a8a', '#c9a24a', '#4f7a80'], r()), r(), r()), hat: od(pick(['#c9402c', '#e0b050', '#5a7a9a', WHITE], r())), skin, sleeve: 'bare', leg: 'leg', legs: skin, shoe: od(pick(SLIPPERS, r())), stripe: 0 }
  const light = pale && seed * 71 % 1 < .72, robe = vary(pick(light ? PALE : ROBES, r()), r(), r() * (light ? .5 : 1)), h = r(), b = r(), body = r() < (winter ? .3 : .12) ? 'burn' : r() < .72 ? 'djel' : 'gown', hood = body !== 'gown' && h < (winter ? .55 : .3)
  const head = hood ? (b < .4 ? 'hoodb' : b < .5 ? 'hoodw' : 'hood') : h < .66 ? (b < .4 ? 'turbanb' : b < .56 ? 'turbanw' : 'turban') : h < .84 ? (b < .4 ? 'fezb' : 'fez') : h < .97 ? (b < .4 ? 'capb' : 'cap') : 'shaven'
  return { kind: 'man', ht: lerp(1.62, 1.8, r()), body, head, robe, hat: hood ? robe : head.startsWith('fez') ? od('#c2321f') : head.startsWith('cap') ? od(pick(CAPS, r())) : od(pick(TURBANS, r())), skin, sleeve: 'wide', leg: 'trouser', legs: od(pick([WHITE, '#d8c39c', '#8a7a6a'], r())), shoe: od(pick(SLIPPERS, r())), stripe: body === 'gown' ? 1 : r() < .28 ? 1 : 0, second: body === 'gown' ? od(pick(['#a8412c', '#5a3b30', '#3f5a6a'], r())) : od(pick(['#5a3b30', '#f0e6d2', '#4a4a78', '#6a4636'], r())) }
}
const like = (seed, who, o) => { const l = dress(seed, who); for (const k of ['robe', 'hat', 'skin', 'second', 'legs', 'shoe']) if (typeof o[k] === 'string') o[k] = od(o[k]); return { ...l, ...o } }
// The people you come to know, dressed so you can pick them out from the terrace.
export const REGULARS = {
  storyteller: like(.11, 'man', { ht: 1.92, body: 'gown', head: 'turbanw', robe: '#f3ecdf', hat: '#f6eedc', skin: '#a5663f', stripe: 1, second: '#a8412c' }),
  drummer: like(.12, 'man', { ht: 1.68, body: 'djel', head: 'cap', robe: '#7a3f32', hat: '#e8e3da', stripe: 0 }),
  water: like(.13, 'man', { ht: 1.84, body: 'tunic', head: 'capb', robe: '#c23a26', hat: '#c23a26', skin: '#a5663f', sleeve: 'tight', leg: 'trouser', legs: '#e8dcc0', stripe: 0, gear: 'water' }),
  oranges: like(.14, 'man', { ht: 1.74, body: 'djel', head: 'turbanb', robe: '#6d7f9c', hat: '#f0e4c8', stripe: 0 }),
  tailor: like(.15, 'man', { ht: 1.72, body: 'gown', head: 'fezb', robe: '#e6dcc4', hat: '#c2321f', stripe: 0, second: '#7a4a5a' }),
  apprentice: like(.16, 'boy', { ht: 1.32, head: 'boycap', robe: '#5f7fa0', hat: '#e8e3da', stripe: 0 }),
  bread: like(.17, 'boy', { ht: 1.48, head: 'boycap', robe: '#8d9ab6', hat: '#c9b48a', stripe: 0 }),
  runner1: like(.18, 'boy', { ht: 1.24, head: 'bare', robe: '#d08a3c', stripe: 0 }), runner2: like(.19, 'boy', { ht: 1.18, head: 'boycap', robe: '#6d6f96', hat: '#a9573e', stripe: 0 }), runner3: like(.2, 'boy', { ht: 1.31, head: 'bare', robe: '#a9502f', stripe: 0 }),
  dancer: like(.21, 'man', { ht: 1.75, body: 'gown', head: 'cap', robe: '#c2432c', hat: '#e8e3da', skin: '#6f4530', stripe: 1, second: '#f0c04a' }),
  ...Object.fromEntries([0, 1, 2, 3].map(i => ['band' + i, like(.22 + i * .01, 'man', { ht: 1.72 + i * .02, body: 'gown', head: i % 2 ? 'capb' : 'cap', robe: '#ece4d4', hat: '#b5402c', skin: ['#6f4530', '#8d5636'][i % 2], stripe: 1, second: '#b5402c' })])),
  ...Object.fromEntries([0, 1, 2, 3, 4, 5].map(i => ['tumbler' + i, like(.3 + i * .01, 'boy', { ht: i === 5 ? 1.28 : 1.6, head: 'boycap', robe: i === 3 || i === 4 ? '#d9a53c' : '#c9402c', hat: '#e9dfc6', stripe: 0 })])),
  breadwoman: like(.4, 'woman', { ht: 1.58, robe: '#e7d9bd', hat: '#e7d9bd', head: 'veil' }), mintman: like(.41, 'man', { ht: 1.7, body: 'djel', head: 'straw', robe: '#7f8a5a', hat: '#d9b060', stripe: 1, second: '#e8e3da' }),
  letters: like(.42, 'man', { ht: 1.68, body: 'djel', head: 'turbanw', robe: '#5a5a72', hat: '#f0e8d8', stripe: 0 }), cabman: like(.43, 'man', { ht: 1.72, body: 'burn', head: 'turbanb', robe: '#4e5a48', hat: '#d9b56a' }),
  barber: like(.49, 'man', { ht: 1.74, body: 'gown', head: 'turban', robe: '#d8c39c', hat: '#e8e3da', stripe: 1, second: '#3f5a6a' }),
  sweeper: like(.44, 'man', { ht: 1.64, body: 'tunic', head: 'shaven', robe: '#8c7a62', sleeve: 'tight', leg: 'trouser', legs: '#a89878', stripe: 0 }), porter: like(.45, 'man', { ht: 1.78, body: 'tunic', head: 'turban', robe: '#4e5f94', hat: '#c98a4a', sleeve: 'tight', leg: 'trouser', legs: '#cbb893', stripe: 0 }),
  // the troupe
  troupe0: like(.81, 'man', { ht: 1.7, body: 'tunic', head: 'capb', robe: '#e9e2d0', hat: '#c2432c', sleeve: 'tight', leg: 'trouser', legs: '#c2432c', stripe: 0 }), troupe1: like(.82, 'girl', { ht: 1.36, robe: '#e0a030', hat: '#2f6f78' }), troupe2: like(.83, 'man', { ht: 1.66, body: 'gown', head: 'turbanb', robe: '#3f6a78', hat: '#e9d9a8', stripe: 1, second: '#d9a53c' }), troupe3: like(.84, 'man', { ht: 1.8, body: 'burn', head: 'fez', robe: '#b8452e', hat: '#c2321f' }),
  // of the day
  bucketboy: like(.76, 'boy', { ht: 1.36, head: 'boycap', robe: '#4f7f8a', hat: '#c9402c', stripe: 0 }), tankman: like(.77, 'man', { ht: 1.7, body: 'tunic', head: 'straw', robe: '#e6dcc4', hat: '#d9b060', sleeve: 'tight', leg: 'trouser', legs: '#8a7a6a', stripe: 0 }),
  teaman: like(.51, 'man', { ht: 1.7, body: 'gown', head: 'capb', robe: '#efe6d6', hat: '#e8e3da', stripe: 0, second: '#3f6a78' }), teaboy: like(.52, 'boy', { ht: 1.4, head: 'boycap', robe: '#c9843c', hat: '#e8e3da', stripe: 0 }),
  snakes0: like(.53, 'man', { ht: 1.7, body: 'djel', head: 'turbanb', robe: '#c08d4a', hat: '#c98a4a', stripe: 1, second: '#5a3b30' }), snakes1: like(.54, 'man', { ht: 1.66, body: 'gown', head: 'turban', robe: '#e6d4b4', hat: '#d9b56a', stripe: 0 }), snakes2: like(.55, 'man', { ht: 1.78, body: 'gown', head: 'turbanb', robe: '#5f7f78', hat: '#e2cfa8', stripe: 1, second: '#e9d9a8' }),
  healer: like(.56, 'man', { ht: 1.76, body: 'djel', head: 'turbanw', robe: '#7a4a6a', hat: '#efe6d6', stripe: 0 }), soupman: like(.57, 'man', { ht: 1.72, body: 'burn', head: 'hoodb', robe: '#8f6a44', hat: '#8f6a44', apron: 1 }),
  ...Object.fromEntries([0, 1, 2, 3].map(i => ['player' + i, like(.58 + i * .01, 'man', { ht: 1.7 + i * .03, body: 'gown', head: ['turban', 'turbanb', 'turbanw', 'capb'][i], robe: ['#f0e6d2', '#e8e3da', '#f0e2c6', '#d9803c'][i], hat: ['#f2e8d8', '#e2cfa8', '#e8e3da', '#c2321f'][i], stripe: i === 3 ? 1 : 0, second: '#f0c04a' })])),
  luteboy: like(.63, 'man', { ht: 1.62, body: 'gown', head: 'capb', robe: '#d8b060', hat: '#5a6a8c', stripe: 0 }), aunt: like(.64, 'woman', { ht: 1.54, robe: '#8f7f92', hat: '#8f7f92', head: 'veil' }), bride: like(.65, 'woman', { ht: 1.62, robe: '#f8eed8', hat: '#d8402c', head: 'veil', stripe: 1, second: '#d9a53c' }), bread2: like(.66, 'boy', { ht: 1.3, head: 'bare', robe: '#7f8a5a', stripe: 0 }),
  nephew: like(.67, 'man', { ht: 1.58, body: 'tunic', head: 'capb', robe: '#d9583c', hat: '#e2cfa8', skin: '#8d5636', sleeve: 'tight', leg: 'trouser', legs: '#e8dcc0', stripe: 0, gear: 'water' }), 'old water': like(.13, 'man', { ht: 1.8, body: 'tunic', head: 'capb', robe: '#c23a26', hat: '#c23a26', skin: '#a5663f', sleeve: 'tight', leg: 'trouser', legs: '#e8dcc0', stripe: 0 }),
  rival2: like(.68, 'man', { ht: 1.7, body: 'gown', head: 'fezb', robe: '#d9a53c', hat: '#c2321f', stripe: 1, second: '#7a2f4a' }), crier0: like(.69, 'man', { ht: 1.74, body: 'gown', head: 'cap', robe: '#efe6d6', hat: '#c8402c', apron: 1, sleeve: 'tight' }), crier1: like(.71, 'man', { ht: 1.68, body: 'gown', head: 'turbanb', robe: '#a9bccc', hat: '#e8e3da', apron: 1, sleeve: 'tight' }),
  ...Object.fromEntries([0, 1, 2].map(i => ['lad' + i, like(.72 + i * .01, 'man', { ht: 1.6, body: 'tunic', head: ['capb', 'bare', 'boycap'][i], robe: ['#4f8a7a', '#c9702c', '#5a5fa0'][i], hat: '#e8e3da', sleeve: 'tight', leg: 'trouser', legs: '#d8c39c', stripe: 0, apron: 1 })])),
  rival: like(.46, 'man', { ht: 1.76, body: 'burn', head: 'turbanb', robe: '#3f5a94', hat: '#d9a53c', stripe: 0 }), watchman: like(.47, 'man', { ht: 1.8, body: 'burn', head: 'hoodb', robe: '#4e362f', hat: '#4e362f' }), nougat: like(.48, 'man', { ht: 1.66, body: 'djel', head: 'fez', robe: '#94606c', hat: '#c2321f' })
}
const cooks = new Map()
export const cook = i => { if (!cooks.has(i)) { const r = run(.61 + i * .0131), l = dress(.51 + i * .0177, 'man'); cooks.set(i, { ...l, body: 'gown', head: ['cap', 'turban', 'fez', 'capb', 'turbanb'][Math.floor(r() * 5)], robe: od(['#e8e3da', '#e8e3da', '#d8c39c', '#8a9ab8'][Math.floor(r() * 4)]), hat: od(['#e8e3da', '#e2cfa8', '#c2321f', '#a9573e', '#dcdce4'][Math.floor(r() * 5)]), apron: 1, sleeve: 'tight', stripe: 0 }) } return cooks.get(i) }
export { od }
