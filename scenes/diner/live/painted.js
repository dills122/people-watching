// The approved picture, pose by pose: how everyone was holding themselves at four in the morning.
import { TH } from './lamps.js'
const { PI } = Math
export const stand = o => ({ hl: [.24, .84, .05], hr: [-.24, .84, .05], pel: [.02, .945, 0], fl: [.12, .08, .05], fr: [-.1, .08, -.03], fly: .3, fry: -.25, ...o })
export const stool = o => ({ pel: [0, .8, 0], lean: .06, fl: [.16, .3, .34], fr: [-.16, .3, .3], hl: [.14, .98, .3], hr: [-.14, .98, .3], ...o })
export const booth = o => ({ pel: [0, .56, 0], lean: .14, fl: [.1, .08, .4], fr: [-.1, .08, .4], hl: [.12, .82, .42], hr: [-.12, .82, .42], rl: 1.2, rr: -1.2, ...o })
const step = (s, o) => ({ pel: [0, .925, 0], lean: .06, fl: [.085, .085, s], fr: [-.085, .15, -s - .02], flp: -.2, frp: .6, tr: -.5, twist: .12 * Math.sign(s), hl: [.23, .86, -s * .75], hr: [-.23, .87, s * .85], ...o })
export const POSES = {
  counterman: { yaw: .34, p: stand({ lean: .04, hl: [.05, 1.24, .3], hr: [-.09, 1.2, .32], hp: .04, hy: .12, L: 'grip', R: 'grip' }), f: { smile: .7, brow: .3 } },
  cook: { yaw: -.6, p: stand({ lean: .04, hl: [.06, 1.27, .36], hr: [-.17, 1.26, .36], rl: 1.3, rr: -1.3, hy: .5, L: 'open', R: 'open' }), f: { open: .5, brow: .4 } },
  waitress: { yaw: .12, p: stand({ lean: .1, hl: [.2, 1.16, .38], hr: [-.2, 1.0, .2], hp: .08, hy: .16, roll: .08, L: 'grip' }), f: { smile: .9, gx: .3, gy: -.6 } },
  boothwoman: { yaw: PI / 2 - .5, p: booth({ lean: .18, hl: [.16, .8, .42], hr: [-.09, 1.0, .3], er: [-.7, -1, .2], gr: [.1, 1, -.1], rr: 0, hy: .12, roll: -.06 }), f: { smile: 1, brow: .4, gx: .5 } },
  boothman: { yaw: -PI / 2 + .5, p: booth({ fl: [.1, .08, .2], fr: [-.1, .08, .24], lean: .2, hl: [.12, .8, .5], hr: [-.1, .8, .44], hy: -.05 }), f: { smile: .8, brow: .2, gx: -.5 } },
  nurse: { yaw: PI / 2 - .35, p: booth({ hl: [.055, 1.03, .33], hr: [-.055, 1.03, .33], rl: 0, rr: 0, hy: .08, L: 'grip', R: 'grip' }), f: { smile: .5, gx: .4 } },
  telephone: { yaw: -PI / 2 + .28, p: booth({ lean: .1, twist: .45, hl: [.24, .8, .36], hr: [.02, 1.1, .28], er: [-.8, -1, .3], gr: [0, 1, .2], rr: 0, hy: .4, roll: .1 }), f: { brow: .6, smile: .2, gx: .2 } },
  sailor: { yaw: -.1, p: stool({ lean: .1, hl: [.17, 1.0, .3], hr: [-.1, 1.2, .32], hy: -.15, R: 'grip', rl: 1.2 }), f: { smile: 1, open: .3, brow: .5 } },
  conductor: { yaw: .5, p: stool({ hl: [.2, 1.26, .42], el: [.6, -1, 0], hr: [-.2, .98, .26], hy: .1, rr: -1.2, L: 'open' }), f: { open: .6, brow: .5, smile: .4 } },
  nightman: { yaw: -.75, p: stool({ lean: .02, hl: [.1, .98, .34], hr: [-.14, 1.0, .3], hy: -.1, rl: 1.2, rr: -1.2 }), f: { smile: .8, gx: -.4 } },
  nightman2: { yaw: .32, p: stool({ lean: .12, hl: [.16, 1.0, .3], hr: [-.12, 1.2, .3], hy: .12, R: 'grip', rl: 1.2 }), f: { smile: .3, brow: -.2 } },
  oldman: { yaw: PI + .75, p: stool({ lean: .3, slouch: .16, hp: .2, hy: -.5, hl: [.16, 1.12, .42], hr: [-.14, 1.16, .42], R: 'grip', rl: 1.2 }), f: {} },
  dot: { yaw: .5, p: stand({ hl: [.2, 1.06, .3], hr: [-.2, 1.06, .3], hy: .05, rl: 1.3, rr: -1.3 }), f: { smile: .7 } },
  musician: { yaw: -PI / 2 + .42, p: step(.27, { hl: [.27, 1.0, .28], hr: [-.24, .82, .02], hp: -.03, hy: .12, R: 'grip' }), f: { smile: .5, gx: -.3 } },
  milkman: { yaw: .55, p: stand({ lean: -.06, hl: [.21, 1.0, .33], hr: [-.21, 1.0, .33], el: [.8, -1, -.3], er: [-.8, -1, -.3], hy: .1, fl: [.13, .08, .1], fr: [-.12, .08, -.06], L: 'grip', R: 'grip' }), f: { brow: .4, smile: .3 } },
  smoker: { yaw: -.25, p: { pel: [0, .92, .06], lean: -.1, slouch: .06, fl: [.1, .08, .2], fr: [-.06, .1, .34], fly: .2, fry: -.15, hl: [.12, 1.36, .24], el: [1, -.8, .1], hr: [-.17, .92, .14], er: [-1, -.4, -.2], hp: .06, hy: .2, L: 'grip' }, f: { brow: -.4, gy: -.3 } },
  policeman: { yaw: -PI / 2 + .55, p: step(.24, { hl: [.25, .98, .16], hr: [-.15, 1.66, .16], er: [-1, -.4, .2], gr: [.45, .7, .1], hy: .6, lean: .02, L: 'grip', R: 'open' }), f: { smile: .7, brow: .2 } },
  lunchpail: { yaw: PI / 2 - .5, p: step(.24, { hr: [-.24, .84, .04], hl: [.08, 1.14, .24], hy: -.05, R: 'grip' }), f: { smile: .7, gx: .4 } },
  seller: { yaw: .1, p: stand({ lean: .04, hl: [.34, 1.2, .32], el: [1, -.8, -.2], hr: [-.12, 1.03, .26], er: [-1, -.8, -.2], hy: .1, fl: [.14, .08, .08], L: 'grip', R: 'grip' }), f: { open: .9, brow: .4 } },
  coupleman: { yaw: -.28 - TH, p: step(.22, { hl: [.24, 1.02, .16], rl: .8 }), f: { smile: .6 } },
  couplewoman: { yaw: -.28 - TH, p: step(.2, { fl: [.085, .15, -.22], fr: [-.085, .085, .2], flp: .5, frp: -.2, tl: -.4, tr: 0, hr: [-.18, 1.04, .12], hy: -.2 }), f: { smile: .9 } },
  cabbie: { yaw: -.5 - TH, p: { pel: [0, .93, -.02], lean: -.06, slouch: .05, fl: [.1, .08, .2], fr: [-.06, .08, .26], hl: [-.1, 1.17, .24], hr: [.1, 1.13, .25], el: [.9, -.8, .1], er: [-.9, -.8, .1], gl: [-1, .1, 0], gr: [1, .1, 0] }, f: { smile: .3 } },
  sweeper: { yaw: .75 - TH, p: step(.16, { lean: .22, hl: [.12, 1.2, .3], hr: [-.1, .86, .34], L: 'grip', R: 'grip' }), f: {} },
  upstairswoman: { p: stand({ lean: .22, hl: [.24, .76, .3], hr: [-.24, .76, .3], el: [1, -.4, -.3], er: [-1, -.4, -.3], hp: .2, hy: .3 }), yaw: 0, f: { smile: .4 } },
  upstairsman: { p: stand({ lean: .22, hl: [.24, .76, .3], hr: [-.24, .76, .3], el: [1, -.4, -.3], er: [-1, -.4, -.3], hp: .15, hy: -.35 }), yaw: 0, f: {} }
}
