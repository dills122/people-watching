// What things are made of. One byte per pixel names the matter; this table says how it takes light and whether it gives any.
export const C = {
  SKY: 0, MATTE: 1, SATIN: 2, SEMI: 3, GLOSS: 4, SHINY: 5, STEEL: 6, CHROME: 7, ENAMEL: 8, GLASSY: 9, ASPH: 10, WALK: 11,
  BOARD: 12, SIGN: 13, SIGNB: 14, OPEN: 15, LAMPIN: 16, CLOCK: 17, STREET: 18, GILD: 19, ROOM: 20, ROOM2: 21,
  EMBER: 22, HEAD: 23, TAIL: 24, TAXI: 25, TRAIN: 26, SKIN: 27, EYE: 28, CARPAINT: 29, DYED: 30, JUKE: 31, FLAME: 32, BULB: 33, PANE: 64
}
// code: [gloss, metal, share of light returned, glow, which switch turns the glow on]
export const SWITCH = { on: 0, sign: 1, open: 2, inside: 3, street: 4, room: 5, room2: 6, cars: 7, trains: 8, face: 9, juke: 10, bulbs: 11 }
const T = {
  MATTE: [0, 0, 1, 0, 'on'], SATIN: [.15, 0, 1, 0, 'on'], SEMI: [.3, 0, 1, 0, 'on'], GLOSS: [.5, 0, 1, 0, 'on'], SHINY: [.9, 0, 1, 0, 'on'],
  STEEL: [.5, .55, 1, 0, 'on'], CHROME: [.9, .8, 1, 0, 'on'], ENAMEL: [.5, .12, 1, 0, 'on'], GLASSY: [1, .1, 1, .12, 'inside'], ASPH: [0, 0, 1, 0, 'on'], WALK: [0, 0, 1, 0, 'on'],
  BOARD: [0, 0, 1, .32, 'inside'], SIGN: [0, 0, .45, 2.6, 'sign'], SIGNB: [.02, 0, .9, .5, 'sign'], OPEN: [0, 0, .3, 2.4, 'open'], LAMPIN: [0, 0, .7, 5, 'inside'], CLOCK: [0, 0, .5, 1.2, 'inside'],
  STREET: [.3, 0, .6, 3, 'street'], GILD: [.2, 0, 1, .12, 'on'], ROOM: [0, 0, .25, .9, 'room'], ROOM2: [0, 0, .25, .9, 'room2'],
  EMBER: [0, 0, 1, 2.2, 'on'], HEAD: [.9, 0, .5, 6, 'cars'], TAIL: [.8, 0, .6, .95, 'cars'], TAXI: [0, 0, .5, 1.6, 'cars'], TRAIN: [.3, 0, .2, 1.7, 'trains'], SKIN: [.05, 0, 1, .15, 'face'], EYE: [.5, 0, 1, .06, 'face'], CARPAINT: [1, .13, 1, 0, 'on'], DYED: [.02, 0, 1, 0, 'on'], JUKE: [.3, 0, .5, 1.5, 'juke'], FLAME: [0, 0, .2, 5, 'on'], BULB: [.6, 0, .5, 3.2, 'bulbs']
}
export const TABLE = Array.from({ length: 64 }, () => [0, 0, 1, 0, 0])
for (const [name, row] of Object.entries(T)) TABLE[C[name]] = [...row.slice(0, 4), SWITCH[row[4]]]
// The nearest plain matter for a surface described by its gloss and metal.
export function plain(gloss, metal) {
  if (metal > .7) return C.CHROME
  if (metal > .3) return C.STEEL
  if (metal > .02) return C.ENAMEL
  return gloss > .7 ? C.SHINY : gloss > .38 ? C.GLOSS : gloss > .22 ? C.SEMI : gloss > .08 ? C.SATIN : C.MATTE
}
