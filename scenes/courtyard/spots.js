// Where people can be, and how you get from one place to another. No drawing.
// In a room: [room, u, seat height or null to stand, facing, what they usually do there, order front to back].
import { ROOMS, LAND, F, M, ROOF, FL, STAIR, sillOf } from './place.js'
const inside = {
  'a0.desk': ['a0', 48, -17, 1, 'type'], 'a0.stand': ['a0', 30, null, 1, 'drink'], 'a0.win': ['a0', 104, null, -1, 'think'],
  'b0.bed': ['b0', 56, -10, 1, 'sleep'], 'b0.mirror': ['b0', 48, null, 1, 'primp'], 'b0.win': ['b0', 40, null, 1, 'gaze'],
  'c0.chair': ['c0', 32, -14, 1, 'read'], 'c0.stand': ['c0', 56, null, -1, 'drink'],
  'd0.easel': ['d0', 180, null, -1, 'paint'], 'd0.look': ['d0', 192, null, -1, 'think'], 'd0.brew': ['d0', 34, null, 1, 'drink'], 'd0.floor': ['d0', 160, null, -1, 'sweep'],
  'e0.w': ['e0', 30, -17, 1, 'cards'], 'e0.e': ['e0', 120, -17, -1, 'cardsE'], 'e0.stand': ['e0', 92, null, -1, 'serve'], 'e0.win': ['e0', 128, null, -1, 'gaze'],
  'f0.hoop': ['f0', 98, null, 1, 'hoop'], 'f0.bed': ['f0', 34, -20, 1, 'sleep'], 'f0.sit': ['f0', 44, -18, 1, 'read'], 'f0.stand': ['f0', 80, null, 1, 'gaze'],
  'g0.sink': ['g0', 24, null, -1, 'wash1'], 'g0.table': ['g0', 46, null, 1, 'cook'], 'g0.eat': ['g0', 15, -8, 1, 'eat'],
  'h0.sofa': ['h0', 14, -8, 1, 'read'], 'h0.sofa2': ['h0', 40, -8, 1, 'knit', 1], 'h0.stand': ['h0', 34, null, -1, 'gaze'],
  'a1.walk': ['a1', 50, null, 1, 'baby'], 'a1.crib': ['a1', 74, null, 1, 'tend'], 'a1.stand': ['a1', 34, null, 1, 'drink'],
  'b1.sill': ['b1', 34, 4, 1, 'listen', 0, 'over'], 'b1.stand': ['b1', 44, null, 1, 'drink'], 'b1.floor': ['b1', 66, 6, -1, 'read'],
  'c1.sill': ['c1', 28, -4, 1, 'trumpet', 0, 'over'], 'c1.dress': ['c1', 58, null, 1, 'primp'], 'c1.stand': ['c1', 36, null, 1, 'drink'], 'c1.bed': ['c1', 20, -6, 1, 'read'],
  'd1.ray': ['d1', 84, null, 1, 'lead'], 'd1.lena': ['d1', 146, null, -1, 'follow'], 'd1.disc': ['d1', 78, null, -1, 'record'], 'd1.mid': ['d1', 120, null, 1, 'step'], 'd1.floor': ['d1', 160, 4, -1, 'homework'],
  'e1.iron': ['e1', 58, null, 1, 'iron'], 'e1.stand': ['e1', 104, null, -1, 'drink'], 'e1.eat': ['e1', 24, null, 1, 'eatUp'],
  'f1.sill': ['f1', 100, 2, 1, 'chat', 0, 'over'], 'f1.stand': ['f1', 74, null, 1, 'cook'], 'f1.eat': ['f1', 116, null, -1, 'drink'], 'f1.eat2': ['f1', 40, null, 1, 'eatUp'],
  'g1.sill': ['g1', 24, 3, -1, 'chatback', 0, 'over'], 'g1.sink': ['g1', 34, null, 1, 'wash1'], 'g1.eat': ['g1', 24, null, 1, 'eatUp'],
  'h1.chair': ['h1', 24, -14, 1, 'read'], 'h1.type': ['h1', 24, -14, 1, 'laptype'], 'h1.stand': ['h1', 40, null, -1, 'tendPlants'],
  'a2.l': ['a2', 34, -16, 1, 'watch'], 'a2.r': ['a2', 60, -16, 1, 'popcorn'], 'a2.stand': ['a2', 96, null, -1, 'dust'],
  'b2.mirror': ['b2', 32, null, 1, 'tie'], 'b2.stand': ['b2', 40, null, 1, 'read2'],
  'c2.sew': ['c2', 70, -14, -1, 'sew'], 'c2.stand': ['c2', 66, null, -1, 'measure'],
  'd2.kid1': ['d2', 84, -19, 1, 'supperKid', -2], 'd2.kid2': ['d2', 120, -18, -1, 'supperKid2', -1], 'd2.mother': ['d2', 158, null, -1, 'serveBowl', 0], 'd2.father': ['d2', 42, -16, 1, 'supper', 1], 'd2.nonna': ['d2', 190, -16, -1, 'supperNonna', 2], 'd2.sit': ['d2', 150, -16, -1, 'supper', 0], 'd2.stand': ['d2', 110, null, 1, 'dust', -3],
  'e2.chair': ['e2', 66, -20, 1, 'phone'], 'e2.read': ['e2', 66, -20, 1, 'read'], 'e2.stand': ['e2', 98, null, -1, 'primp'],
  'f2.stove': ['f2', 66, null, -1, 'feed'], 'f2.cook': ['f2', 66, null, -1, 'cook'], 'f2.high': ['f2', 116, -26, -1, 'highchair'], 'f2.eat': ['f2', 94, null, -1, 'eatUp', -1], 'f2.eat2': ['f2', 122, null, -1, 'eatUp', -1],
  'g2.bed': ['g2', 38, -10, 1, 'sleep'], 'g2.stand': ['g2', 30, null, 1, 'primp'],
  'h2.table': ['h2', 46, -8, -1, 'paper'], 'h2.stand': ['h2', 38, null, 1, 'drink'],
  'a3.wash': ['a3', 50, null, 1, 'wash'], 'a3.dry': ['a3', 104, null, -1, 'dry'], 'a3.cook': ['a3', 74, null, 1, 'cookF'],
  'b3.sofa': ['b3', 28, -8, 1, 'read'], 'b3.stand': ['b3', 70, null, 1, 'primp'], 'b3.shade': ['b3', 44, null, 1, 'primp'],
  'c3.sill': ['c3', 56, 3, -1, 'plane', 0, 'over'], 'c3.bed': ['c3', 26, -12, 1, 'read'], 'c3.stand': ['c3', 48, null, 1, 'drink'],
  'd3.stool': ['d3', 100, -16, -1, 'piano', 0], 'd3.teach': ['d3', 146, null, -1, 'teach', 1], 'd3.own': ['d3', 100, -16, -1, 'piano', 0], 'd3.stand': ['d3', 160, null, -1, 'drink'],
  'e3.head': ['e3', 74, null, 1, 'attend', -2], 'e3.l': ['e3', 32, -10, 1, 'party', -1], 'e3.r': ['e3', 118, -10, -1, 'party', -1], 'e3.mid': ['e3', 75, -12, 1, 'blow', 0], 'e3.eatL': ['e3', 34, -10, 1, 'supper', -1], 'e3.eatR': ['e3', 112, -10, -1, 'homeworkT', -1],
  'f3.desk': ['f3', 66, -17, 1, 'proof'], 'f3.stand': ['f3', 48, null, 1, 'drink'],
  'g3.bed': ['g3', 36, -14, 1, 'sleep'], 'g3.stand': ['g3', 44, null, -1, 'gaze'],
  'h3.win': ['h3', 34, 2, -1, 'smoke'], 'h3.table': ['h3', 44, -8, -1, 'write'], 'h3.stand': ['h3', 38, null, -1, 'eatUp'],
  'a4.chair': ['a4', 38, -14, 1, 'read'], 'a4.stand': ['a4', 90, null, 1, 'dust'],
  'b4.bench': ['b4', 66, null, -1, 'mend'], 'c4.door': ['c4', 52, null, 1, 'coffee', 0, 'over'], 'c4.in': ['c4', 46, null, 1, 'drink'],
  'd4.l': ['d4', 66, null, 1, 'fold'], 'd4.r': ['d4', 176, null, -1, 'fold2'], 'd4.machine': ['d4', 56, null, -1, 'load'], 'd4.other': ['d4', 158, null, 1, 'load'],
  'e4.stove': ['e4', 92, null, 1, 'cook'], 'e4.table': ['e4', 22, -10, 1, 'supper'], 'e4.table2': ['e4', 66, -10, -1, 'homeworkT'], 'e4.stand': ['e4', 40, null, 1, 'drink', -1],
  'f4.vanity': ['f4', 74, -12, 1, 'primpSit'], 'f4.stand': ['f4', 62, null, 1, 'step'], 'f4.read': ['f4', 60, null, 1, 'read2'],
  'a0.lean': ['a0', 128, null, 1, 'gaze'], 'b0.sit': ['b0', 30, -10, 1, 'read'], 'c0.win': ['c0', 74, null, -1, 'gaze'], 'd0.sit': ['d0', 38, -10, 1, 'read'], 'd0.wash': ['d0', 60, null, -1, 'mix'], 'd0.pose': ['d0', 30, null, 1, 'stand'],
  'f0.win': ['f0', 128, null, -1, 'gaze'], 'g0.stand': ['g0', 34, null, -1, 'drink', -1], 'h0.phone': ['h0', 52, null, -1, 'call'], 'a1.r': ['a1', 112, null, -1, 'gaze', -2], 'a1.low': ['a1', 24, null, 1, 'fold1'],
  'b1.play': ['b1', 60, 6, -1, 'play'], 'c1.disc': ['c1', 62, null, 1, 'record'], 'd1.l': ['d1', 76, null, 1, 'drink'], 'd1.win': ['d1', 176, null, -1, 'gaze'], 'e1.hang': ['e1', 84, null, 1, 'hang'], 'e1.wait': ['e1', 128, null, -1, 'stand'],
  'f1.tap': ['f1', 56, null, -1, 'tins'], 'h1.look': ['h1', 58, null, -1, 'gaze'], 'a2.row': ['a2', 46, null, 1, 'stand'], 'a2.set': ['a2', 100, null, 1, 'mend'], 'b2.door': ['b2', 46, null, 1, 'primp'], 'c2.fit': ['c2', 34, null, 1, 'stand'], 'c2.kneel': ['c2', 70, 0, -1, 'pin'],
  'd2.win': ['d2', 186, null, -1, 'gaze'], 'd2.lay': ['d2', 134, null, -1, 'serve', -1], 'e2.pace': ['e2', 124, null, -1, 'rehearse'], 'f2.sink': ['f2', 96, null, 1, 'dust'], 'h2.fry': ['h2', 44, null, 1, 'cook'], 'a3.stand': ['a3', 113, null, -1, 'read2'], 'a3.l': ['a3', 26, null, 1, 'tins'],
  'b3.iron': ['b3', 62, null, -1, 'fold1'], 'c3.floor': ['c3', 62, 4, -1, 'play'], 'd3.win': ['d3', 176, null, -1, 'gaze'], 'd3.wait': ['d3', 122, null, -1, 'stand', -1], 'e3.stand': ['e3', 104, null, -1, 'serve', -2], 'e3.win': ['e3', 60, null, 1, 'gaze', -2], 'f3.pack': ['f3', 28, null, 1, 'pack'], 'h3.cook': ['h3', 54, null, -1, 'cook'],
  'a4.phone': ['a4', 92, null, 1, 'call'], 'a4.win': ['a4', 122, null, -1, 'gaze'], 'b4.look': ['b4', 34, null, -1, 'tins'], 'd4.m': ['d4', 118, null, -1, 'chatter'], 'd4.read': ['d4', 140, null, 1, 'read2'], 'e4.r': ['e4', 118, null, -1, 'dust', -1], 'f4.mirror': ['f4', 76, null, 1, 'primp'], 'f4.sit': ['f4', 30, 2, 1, 'read'], 'h4.stand': ['h4', 40, null, -1, 'drink'], 'c4.mail': ['c4', 60, null, -1, 'post'],
  'g4.bed': ['g4', 38, -12, 1, 'sleep'], 'h4.table': ['h4', 44, -8, -1, 'eat'], 'h4.shelf': ['h4', 36, null, -1, 'tins'],
  // only used on evenings when something is going on (evenings.js)
  'e2.line': ['e2', 134, null, 1, 'reel'], 'g2.line': ['g2', 12, null, -1, 'reel'], 'f0.line': ['f0', 134, null, 1, 'reel'], 'e1.line': ['e1', 17, null, -1, 'reel'], 'a1.line': ['a1', 134, null, 1, 'reel'],
  's0.win': ['s0', 15, null, 1, 'lookdown'], 's1.win': ['s1', 15, null, 1, 'lookdown'], 's2.win': ['s2', 15, null, 1, 'gaze'], 's3.win': ['s3', 15, null, 1, 'lookdown'],
  'd2.far': ['d2', 18, null, 1, 'toast', 3], 'd2.kidup': ['d2', 132, null, 1, 'towel', -2], 'd2.p1': ['d2', 66, null, 1, 'roller', -6], 'd2.p2': ['d2', 142, null, 1, 'roller2', -6], 'd2.p3': ['d2', 190, null, -1, 'hark', -5],
  'd3.a': ['d3', 170, null, -1, 'hark', -4], 'd3.b': ['d3', 192, null, -1, 'hark', -6], 'd3.c': ['d3', 122, null, -1, 'hark', -5], 'd3.floor1': ['d3', 165, 8, -1, 'floorwatch', 4], 'd3.p1': ['d3', 106, null, 1, 'roller', -6], 'd3.p2': ['d3', 150, null, 1, 'roller2', -6], 'd3.p3': ['d3', 194, null, -1, 'hark', -5],
  'a2.b1': ['a2', 12, null, 1, 'hark', -4], 'a2.b2': ['a2', 82, null, 1, 'hark', -4], 'a2.b3': ['a2', 47, null, 1, 'hark', -5], 'a2.b4': ['a2', 102, null, 1, 'hark', -5], 'a2.floor1': ['a2', 78, 10, 1, 'floorwatch', 23], 'a2.floor2': ['a2', 100, 10, 1, 'floorwatch', 23],
  'd1.a': ['d1', 34, null, 1, 'roofdance', -3], 'd1.b': ['d1', 194, null, -1, 'roofdance2', -3], 'd4.o': ['d4', 72, -14, 1, 'cards2'], 'd4.n': ['d4', 126, -14, -1, 'cards2'], 'f2.tub': ['f2', 62, 0, 1, 'tub', 2], 'f2.scrub': ['f2', 92, null, -1, 'scrub', 3], 'f1.kid': ['f1', 94, null, 1, 'towel', 2], 'b1.kid': ['b1', 64, null, 1, 'towel', 2], 'f0.kid': ['f0', 100, null, 1, 'towel', 2],
  'e3.p1': ['e3', 44, null, 1, 'roller', -6], 'e3.p2': ['e3', 108, null, 1, 'roller2', -6], 'e3.p3': ['e3', 76, null, 1, 'hark', -5], 'f1.p1': ['f1', 58, null, 1, 'roller', -6], 'f1.p2': ['f1', 94, null, 1, 'roller2', -6], 'f1.p3': ['f1', 128, null, -1, 'hark', -5]
}
const y0 = LAND.y(0), roofY = ROOF + 16
// Out of doors: [layer, x, y of the feet, seat height above that or null, facing, what they do].
const outside = {
  'land0.pots': ['land', 318, y0, null, 1, 'water'], 'land0.rail': ['land', 360, y0, null, -1, 'gaze'], 'land1.rail': ['land', 330, y0 + FL, null, 1, 'gaze'], 'land1.r': ['land', 470, y0 + FL, null, -1, 'gaze'],
  'land2.sill': ['land', 302, y0 + FL * 2, 17, 1, 'comics'], 'land2.r': ['land', 470, y0 + FL * 2, null, -1, 'gaze'], 'land3.l': ['land', 338, y0 + FL * 3, null, -1, 'bubbles'], 'land3.r': ['land', 480, y0 + FL * 3, null, -1, 'gaze'],
  'land2.arm': ['land', 410, y0 + FL * 2, null, 1, 'near'], 'land0.wash': ['land', 344, y0, null, 1, 'squeegee'], 'land1.wash': ['land', 344, y0 + FL, null, 1, 'squeegee'], 'land2.wash': ['land', 344, y0 + FL * 2, null, 1, 'squeegee'], 'land3.wash': ['land', 344, y0 + FL * 3, null, 1, 'squeegee'],
  'land0.r': ['land', 480, y0, null, -1, 'gaze'], 'land1.l': ['land', 306, y0 + FL, 17, 1, 'gaze'], 'land1.sit': ['land', 478, y0 + FL, 17, -1, 'comics'], 'land2.l': ['land', 336, y0 + FL * 2, null, 1, 'gaze'], 'land2.mid': ['land', 440, y0 + FL * 2, null, -1, 'gaze'], 'land2.steps': ['land', 372, y0 + FL * 2, 17, 1, 'gaze'], 'land3.sit': ['land', 440, y0 + FL * 3, 17, -1, 'gaze'],
  'roof.sun': ['roof', 212, roofY, 24, 1, 'sunbathe'], 'roof.sun2': ['roof', 322, roofY, 24, 1, 'sunbathe'], 'roof.wash': ['roof', 860, roofY, null, 1, 'hangup'], 'roof.sit': ['roof', 940, roofY, 14, 1, 'gaze'], 'roof.pal': ['roof', 1176, roofY, null, -1, 'gaze'],
  'roof.kite': ['roof', 816, roofY, null, -1, 'skyward'], 'roof.a': ['roof', 652, roofY, null, 1, 'roofdance'], 'roof.b': ['roof', 776, roofY, null, -1, 'roofdance2'], 'roof.box': ['roof', 706, roofY, 20, 1, 'radio'], 'roof.feed': ['roof', 1030, roofY, null, 1, 'pigeons'], 'roof.loft': ['roof', 1120, roofY, null, 1, 'loft'], 'roof.edge': ['roof', 330, roofY, null, 1, 'gaze'], 'roof.line': ['roof', 560, roofY, null, 1, 'gaze'],
  // Whoever stands about in the yard stands in front of brick: by the door (552, 606), between the second and third windows (790 to
  // 832), by the tree (1000 to 1060) or at the corner, so that nobody hides the people inside.
  'yard.leaves': ['yard', 706, 884, null, 1, 'sweep'], 'yard.sweep': ['yard', 822, 884, null, -1, 'sweep'], 'yard.sweep2': ['yard', 1236, 876, null, -1, 'sweep'], 'yard.bins': ['yard', 668, 868, null, -1, 'bins'], 'yard.rope1': ['yard', 1160, 884, null, 1, 'turnRope'], 'yard.jump': ['yard', 1238, 862, null, 1, 'jump'], 'yard.rope2': ['yard', 1320, 886, null, -1, 'turnRope2'],
  'yard.chat1': ['yard', 552, 846, null, 1, 'chatter'], 'yard.chat2': ['yard', 606, 846, null, -1, 'chatter'], 'yard.play': ['yard', 832, 862, null, 1, 'stand'], 'yard.sing': ['yard', 1000, 880, null, -1, 'accordion'], 'yard.grind': ['yard', 700, 882, null, 1, 'grind'], 'yard.door': ['yard', 520, 846, null, -1, 'knock'], 'yard.step1': ['yard', 420, 847, 15, 1, 'gaze'], 'yard.step2': ['yard', 516, 847, 15, -1, 'gaze'], 'yard.crate': ['yard', 560, 856, 24, 1, 'gaze'], 'yard.pail': ['yard', 500, 880, null, 1, 'sweep'],
  'yard.tree': ['yard', 1060, 880, null, -1, 'stand'], 'yard.line': ['yard', 542, 848, null, 1, 'stand'], 'yard.ball1': ['yard', 790, 876, null, 1, 'toss1'], 'yard.ball2': ['yard', 1000, 878, null, -1, 'toss2'], 'yard.watch': ['yard', 832, 846, null, 1, 'stand'], 'yard.wall': ['yard', 1040, 847, null, -1, 'stand'],
  'yard.stage1': ['yard', 838, 868, null, 1, 'sword'], 'yard.stage2': ['yard', 896, 864, null, 1, 'queen'], 'yard.stage3': ['yard', 958, 868, null, -1, 'herald'], 'yard.stage4': ['yard', 780, 866, null, 1, 'queen2'], 'yard.ladder': ['yard', 1062, 884, null, -1, 'upladder'],
  'yard.snow1': ['yard', 838, 862, null, 1, 'snowpack'], 'yard.snow2': ['yard', 910, 862, null, -1, 'snowpack'], 'yard.hose': ['yard', 706, 880, null, 1, 'hose'], 'yard.melon1': ['yard', 596, 868, 22, 1, 'melon'], 'yard.melon2': ['yard', 706, 868, 22, -1, 'melon'],
  'land1.bed': ['land', 440, y0 + FL, 5, 1, 'sleepout'], 'land2.bed': ['land', 440, y0 + FL * 2, 5, 1, 'sleepout'], 'land3.bed': ['land', 440, y0 + FL * 3, 5, 1, 'sleepout'], 'roof.bed1': ['roof', 590, roofY, 25, 1, 'sleepout'], 'roof.bed2': ['roof', 860, roofY, 25, 1, 'sleepout'],
  'yard.van1': ['yard', 1290, 892, null, 1, 'lug'], 'yard.van2': ['yard', 1244, 886, null, 1, 'near'],
  'yard.dig0': ['yard', 496, 866, null, 1, 'shovel'], 'yard.dig1': ['yard', 597, 875, null, 1, 'shovel'], 'yard.dig2': ['yard', 698, 876, null, 1, 'shovel'], 'yard.dig3': ['yard', 799, 877, null, 1, 'shovel'], 'yard.dig4': ['yard', 900, 877, null, 1, 'shovel'], 'yard.dig5': ['yard', 1001, 877, null, 1, 'shovel'], 'yard.dig6': ['yard', 1102, 877, null, 1, 'shovel'], 'yard.dig7': ['yard', 1203, 878, null, 1, 'shovel'], 'yard.dig8': ['yard', 1304, 878, null, 1, 'shovel'], 'yard.dig9': ['yard', 1405, 880, null, 1, 'shovel'],
  'yard.t0': ['yard', 904, 856, null, 1, 'unfold'], 'yard.t8': ['yard', 847, 872, null, 1, 'setdown'], 'yard.t9': ['yard', 961, 872, null, -1, 'setdown'],
  'yard.t1': ['yard', 868, 868, 22, 1, 'cards2'], 'yard.t2': ['yard', 940, 868, 22, -1, 'cards2'], 'yard.t3': ['yard', 986, 862, null, -1, 'hark'],
  ...Object.fromEntries([650, 686, 722, 758, 794, 830, 866].map((x, i) => ['yard.film' + (i + 1), ['yard', x, 858 + i % 2 * 4, null, 1, 'film']])), ...Object.fromEntries([540, 896, 508, 932, 966, 574].map((x, i) => ['yard.film' + (i + 8), ['yard', x, 878 + i % 3 * 3, null, 1, 'filmUp']])),
  ...Object.fromEntries([246, 288, 398, 440, 606, 822, 900].map((x, i) => ['roof.sky' + (i + 1), ['roof', x, roofY, null, 1, 'skyward']]))
}
export const SPOTS = {}
const places = {}, links = [], tag = new Map() // tag: which picture layer a node belongs to; none for the parts we cannot see
const node = (name, x, y, where) => { places[name] = [x / M, y / M]; tag.set(places[name], where ? { name, ...where } : { name }) }
const link = (a, b, extra = 0, pace = 1, kind) => links.push([a, b, extra, pace, kind])
// Doors in the back walls of rooms: where, how wide, which side the hinge is on, and the paint.
export const DOORS = { d0: [184, 40, 1, '#aebfab'], f0: [122, 40, 1, '#e39a84'], a1: [30, 40, -1, '#3f6d7d'], e1: [62, 38, -1, '#7dae9f'], a2: [67, 36, -1, '#42788a'], b2: [43, 34, -1, '#dcc391'], e3: [75, 40, 1, '#ab7588'], f3: [66, 38, 1, '#c9953f'], h3: [60, 34, 1, '#879a90'], d4: [112, 36, 1, '#cdb277'], f4: [70, 36, -1, '#ba838b'] }
const REACH = 20 // whoever sits down first stands this far in front of the seat
const flats = {}
for (const r of Object.values(ROOMS)) {
  if (r.stairs) continue; const floor = u => r.at(u, F), where = { layer: 'room', room: r.id }
  { const out = c => (c === r.id[0] ? 17.5 : 27) / r.k; node(r.id + '.L', ...floor(-out('c')), where); node(r.id + '.R', ...floor(r.inner + out('b')), where) } // far enough to be out of sight; b and c are next door with only a thin wall between, see index.js
  link(r.id + '.L', r.id + '.R'); (flats[r.flat] ||= []).push(r)
  if (DOORS[r.id]) { const u = DOORS[r.id][0]; node(r.id + '.door', ...floor(u), where); node(r.id + '.sill', ...r.at(u, F - 5), { ...where, doorway: true }); link(r.id + '.sill', r.id + '.door', 0, .55, 'door'); link(r.id + '.L', r.id + '.door'); link(r.id + '.door', r.id + '.R') }
}
const within = {}, climbers = []
for (const [name, [room, u, seat, d, act, z = 0, over]] of Object.entries(inside)) {
  const r = ROOMS[room], stand = seat === null ? u : u + d * (over ? 0 : REACH); SPOTS[name] = { name, room, u, seat, d, act, z, layer: over || 'room', stand }
  node(name, ...r.at(stand, F), { layer: 'room', room }); if (r.stairs) { climbers.push([name, room]); continue } link(room + '.L', name); link(name, room + '.R'); if (DOORS[room]) link(room + '.door', name)
  for (const other of within[room] ||= []) link(other, name); within[room].push(name)
}
const hall = r => 'hall' + r, deep = 26 // the hall runs behind the rooms
for (let r = 0; r < 5; r++) node(hall(r), 402, ROOMS['a' + r].sill + F + deep)
// The stairs go down behind their own windows: toward us to the half landing, round, and away from us to the next floor.
{ const x = STAIR.x + STAIR.w / 2, y = r => sillOf(r) + F, at = r => ({ layer: 'room', room: 's' + Math.min(3, r) })
  for (let r = 0; r < 5; r++) { node('floor' + r, x - 47, y(r), at(r)); link(hall(r), 'floor' + r, 0, 1.4) }
  for (let r = 0; r < 4; r++) { const [a, m, n, b] = 'amnb'.split('').map(k => 's' + r + '.' + k); node(a, x - STAIR.lane, y(r), at(r)); node(m, x - STAIR.lane, y(r) + FL / 2, at(r)); node(n, x + STAIR.lane, y(r) + FL / 2, at(r)); node(b, x + STAIR.lane, y(r + 1), at(r)); link('floor' + r, a, 0, .8); link(a, m, 0, .5, 'toward'); link(m, n, 0, .6); link(n, b, 0, .5, 'under'); link(b, 'floor' + (r + 1), 0, .8); if (r) link('s' + (r - 1) + '.b', a, 0, .6) }
  for (const [name, room] of climbers) { link(name, room + '.m'); link(name, room + '.n') } }
// The last flight comes down into the back hall, where we can see it through the door.
{ const c = ROOMS.c4, w = { layer: 'room', room: 'c4' }; node('c4.top', c.x + 122, c.sill - 68, w); node('c4.foot', c.x + 32, c.sill + F, w); link('floor4', 'c4.top', 0, 1.4); link('c4.top', 'c4.foot', 0, .55, 'stairs'); node('c4.out', c.x + 27, c.sill + F, w); link('c4.foot', 'c4.out'); link('c4.foot', 'c4.door'); link('c4.foot', 'c4.in'); link('c4.door', 'c4.out'); link('c4.foot', 'c4.mail');  }
for (const [flat, rs] of Object.entries(flats)) {
  const mid = rs[Math.floor(rs.length / 2)], doors = rs.filter(r => DOORS[r.id]); node('in:' + flat, mid.x + mid.w / 2, mid.sill + F + deep); link('in:' + flat, hall(mid.r))
  for (const r of doors) link('in:' + flat, r.id + '.sill')
  rs.sort((a, b) => a.x - b.x).forEach((r, i) => { const cost = DOORS[r.id] ? 9 : 2; if (r.id !== 'c4') { link(r.id + '.L', 'in:' + flat, cost); link(r.id + '.R', 'in:' + flat, cost) } if (i && rs[i - 1].r === r.r) link(rs[i - 1].id + '.R', r.id + '.L') })
}
link('in:hall', 'c4.L'); link('c4.L', 'c4.foot')
node('street', 402, 1500); link('street', hall(4))
for (const [name, [layer, x, y, seat, d, act]] of Object.entries(outside)) { SPOTS[name] = { name, x, y, seat, d, act, z: 0, layer, stand: seat === null || layer === 'land' && seat ? x : x + d * REACH }; node(name, SPOTS[name].stand, y, { layer }) }
const chain = (...names) => names.forEach((n, i) => i && link(names[i - 1], n))
// the fire escape: out of either window, along the iron, down the ladders
for (let r = 0; r < 4; r++) {
  const y = LAND.y(r), on = [['west' + r, 300], ['outB' + r, 336], ['outC' + r, 464], ['east' + r, 500], ['top' + r, r % 2 ? 386 : 416], ['foot' + r, r % 2 ? 384 : 418]]
  for (const [n, x] of on) node(n, x, y, { layer: 'land' })
  chain(...on.sort((a, b) => a[1] - b[1]).map(q => q[0])); for (const n of Object.keys(outside)) if (n.startsWith('land' + r)) for (const [m, x] of on) if (Math.abs(x - SPOTS[n].stand) < 90) link(n, m)
  for (const [c, n] of [['b', 'outB'], ['c', 'outC']]) { const w = `${c}${r}.step`, room = c + r; node(w, n === 'outB' ? 336 : 464, ROOMS[room].sill + F, { layer: 'room', room }); link(room + '.L', w); link(w, room + '.R'); if (DOORS[room]) link(room + '.door', w); for (const s of within[room] || []) link(s, w); link(w, n + r, 9, .06, 'window') }
  if (r) link('top' + (r - 1), 'foot' + r, 5, .4, 'ladder')
}
node('drop', 297, 838, { layer: 'yard' }); node('land3.drop', 297, LAND.y(3), { layer: 'land' }); link('land3.drop', 'drop', 14, .4, 'ladder'); link('land3.drop', 'west3')
// The yard. Two ways across it, one along the wall and one near our sill, so that people go round each other. The alley
// is past the wing; from there it is a minute to the street.
const inYard = { layer: 'yard' }; node('steps', 464, 848, inYard)
const wallSide = [[530, 843], [640, 840], [780, 838], [900, 838], [1000, 840]], ourSide = [[600, 893], [720, 895], [860, 894], [980, 895], [1100, 894], [1210, 895], [1330, 895], [1480, 897]]
wallSide.forEach(([x, y], i) => node('near' + i, x, y, inYard)); ourSide.forEach(([x, y], i) => node('far' + i, x, y, inYard)); node('alley', 1668, 899, inYard); node('away', 1760, 899)
chain(...wallSide.map((_, i) => 'near' + i)); chain('steps', ...ourSide.map((_, i) => 'far' + i), 'alley', 'away'); link('c4.out', 'steps', 0, .6, 'steps'); link('steps', 'near0'); link('drop', 'steps'); link('near1', 'far0'); link('near4', 'far3')
for (const [name, s] of Object.entries(SPOTS)) if (s.layer === 'yard') for (const [lane, label] of [[wallSide, 'near'], [ourSide, 'far']]) lane.map(([x], i) => [Math.abs(x - s.stand), i]).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([d, i]) => { if (d < 160) link(label + i, name) })
// the roof, by the hut at the top of the stairs. It is some way back from the edge, so whoever goes to it gets smaller
node('step', 150, roofY, { layer: 'roof' }); node('hut', 130, ROOF - 5, { layer: 'roof' }); node('hatch', 130, ROOF + 35, { layer: 'roof' }); node('under', 130, ROOF + 60); link('step', 'hut', 0, 1, 'far'); link('hut', 'hatch', 0, .55, 'door'); link('hatch', 'under'); link('under', hall(0));
{ const lane = [180, 290, 400, 520, 600, 690, 800, 900, 980, 1080, 1200]; lane.forEach((x, i) => node('tar' + i, x, roofY - 3, { layer: 'roof' })); chain('step', ...lane.map((_, i) => 'tar' + i)); for (const n of Object.keys(outside)) if (n.startsWith('roof')) lane.map((x, i) => [Math.abs(x - SPOTS[n].stand), i]).sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(([, i]) => link('tar' + i, n)) }

// The shortest way that a neighbour would think of. `cost` is what it feels like: nobody climbs through a window or down
// the iron unless it is clearly the way, and nobody goes through a flat that is not theirs or the one they are visiting.
const near = new Map(Object.keys(places).map(n => [n, []])), known = new Map(), flatOf = n => { const t = tag.get(places[n]); return n.startsWith('in:') ? n.slice(3) : t.room ? ROOMS[t.room].flat : null }
for (const [a, b, extra, pace, kind] of links) {
  if (!places[a] || !places[b]) throw new Error(`No such place: ${a} - ${b}`)
  const d = kind === 'far' ? 3.4 : Math.hypot(places[a][0] - places[b][0], places[a][1] - places[b][1]); near.get(a).push([b, d / (pace < .1 ? 1 : pace) + extra, d, pace, kind]); near.get(b).push([a, d / (pace < .1 ? 1 : pace) + extra, d, pace, kind])
}
const OPEN = new Set(['hall', 'wash', 'stairs'])
const onStairs = (a, b) => /^s\d/.test(a.room || '') && /^s\d/.test(b.room || '')
export function route(from, to, home) {
  const key = from + '>' + to + '>' + home; if (known.has(key)) return known.get(key)
  const mine = new Set([home, flatOf(from), flatOf(to)]), cost = new Map([[from, 0]]), back = new Map(), open = new Set([from])
  while (open.size) {
    let here; for (const n of open) if (here === undefined || cost.get(n) < cost.get(here)) here = n
    open.delete(here); if (here === to) break
    for (const link of near.get(here)) { const [next, c] = link, f = flatOf(next); if (f && !mine.has(f) && !OPEN.has(f)) continue; if (next !== to && next !== from && SPOTS[next]) continue; const t = cost.get(here) + c; if (t < (cost.get(next) ?? Infinity)) { cost.set(next, t); back.set(next, [here, link]); open.add(next) } }
  }
  if (!cost.has(to)) throw new Error(`No way from ${from} to ${to}`)
  // Cut into stretches: how long each is, how fast it goes, and which layer of the picture it is on.
  const parts = []; for (let n = to; n !== from; n = back.get(n)[0]) { const [prev, [, , d, pace, kind]] = back.get(n), a = tag.get(places[prev]), b = tag.get(places[n]), is = l => a.layer === l || b.layer === l; parts.unshift({ a: prev, b: n, p: places[prev], q: places[n], d, pace, kind, room: a.room && a.room === b.room ? a.room : onStairs(a, b) ? b.room : undefined, layer: !a.layer || !b.layer ? null : is('land') ? 'land' : is('yard') ? 'yard' : is('roof') ? 'roof' : a.room === b.room || onStairs(a, b) ? 'room' : null }) }
  let d = 0; for (const s of parts) { s.start = d; s.end = d += s.d }
  const out = { parts, length: d, names: [from, ...parts.map(s => s.b)] }; known.set(key, out); return out
}
export { tag, places }
// People come home to the rooms we cannot see, or go off down the street.
export const hidden = name => name === 'street' || name === 'away' || name.startsWith('in:')
export const yardScale = y => 1.14 + (y - 822) / 62 * .16
// Which part of the picture a spot takes up. Windows on the fire escape share theirs with the landing in front of them.
const across = s => s.room ? ROOMS[s.room].x + s.u * ROOMS[s.room].k : s.x, fire = s => s.layer === 'land' ? +s.name[4] : s.room && /^[bc][0-3]$/.test(s.room) ? +s.room[1] : -1
export const partOf = name => { const s = SPOTS[name], f = fire(s); return f >= 0 ? 'escape' + f : s.room || s.layer }
// Two people cannot be in both of these at once.
const tight = new Map(), WIDE = { 'yard.sweep': 30, 'yard.sweep2': 16, 'yard.leaves': 24, 'yard.tree': 24, 'd1.lena': 20, 'd1.ray': 14, 'd1.mid': 10, 'f0.hoop': 14, 'e1.iron': 8, 'd0.easel': 8 } // swinging arms and skirts need more
export function clash(a, b) {
  if (a === b) return true
  const key = a < b ? a + b : b + a; if (tight.has(key)) return tight.get(key)
  const s = SPOTS[a], q = SPOTS[b]; let v = false
  if (s && q && partOf(a) === partOf(b)) v = s.room && s.room === q.room ? Math.abs(s.u - q.u) < (ROOMS[s.room].inner < 100 ? 20 : 25) + Math.max(WIDE[a] || 0, WIDE[b] || 0) : s.room && q.room ? false : s.room || q.room ? Math.abs(across(s) - across(q)) < (s.seat != null || q.seat != null ? 42 : 30) : Math.hypot(s.x - q.x, (s.y - q.y) * 1.6) < 34 + Math.max(WIDE[a] || 0, WIDE[b] || 0)
  tight.set(key, v); return v
}
