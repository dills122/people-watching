// The building, measured once. Picture units: 1600 x 900. Drawing, light, people and checks all read this.
export const W = 1600, H = 900, ROOF = 142, FL = 134, EYE = 470, CORNER = 1292, F = 14 // F: floors sit this far under the sill
export const COLS = [[78, 150], [290, 92], [418, 92], [580, 210], [846, 150], [1060, 150]]
export const WING = [[1336, 66], [1468, 82]]
// The right-hand wing comes toward us, so heights open out around eye level.
export const wingK = x => 1 + (x - CORNER) / (W - CORNER) * .34, wy = (x, y) => EYE + (y - EYE) * wingK(x)
export const sillOf = r => ROOF + 120 + FL * r
export const LAND = { x0: 268, x1: 532, y: r => ROOF + 131 + FL * r } // the four fire-escape landings
export const M = 63.5 // picture units to a metre, by the height of the people

// Every window is one room. c 0-5 is the main wall, 6 and 7 the wing. r 0 is the top floor. zone is its light.
// Flats, by floor and letter. A flat's visible rooms are listed left to right: someone who walks out of one window's
// right edge comes in at the next one's left. Everything else (front bedrooms, hall, stairs) is behind the wall.
const plan = [
  // top floor
  ['5A', 0, 0, 'Artie’s one room'], ['5B', 1, 0, 'Odessa’s bedroom'], ['5B', 2, 0, 'Odessa’s front room'], ['5C', 3, 0, 'Vera’s studio'],
  ['5D', 4, 0, 'the Lindauers’ table'], ['5E', 5, 0, 'Peggy’s room'], ['5E', 6, 0, 'the Beckers’ kitchen'], ['5E', 7, 0, 'the Beckers’ front room'],
  // fourth
  ['4A', 0, 1, 'the Rosarios’ nursery'], ['4B', 1, 1, 'the Malones'], ['4C', 2, 1, 'Clay’s room'], ['4D', 3, 1, 'the Montoyas’ front room'],
  ['4E', 4, 1, 'Sal’s ironing'], ['4F', 5, 1, 'Dee’s kitchen'], ['4G', 6, 1, 'Betty’s kitchen'], ['4G', 7, 1, 'Betty’s front room'],
  // third
  ['3A', 0, 2, 'the Jensens’ television'], ['3B', 1, 2, 'James’s mirror'], ['3C', 2, 2, 'Rosa’s workroom'], ['3D', 3, 2, 'the Ferrantes’ dining room'],
  ['3E', 4, 2, 'Gloria’s telephone'], ['3F', 5, 2, 'the Bankses’ kitchen'], ['3G', 6, 2, 'Gus’s bedroom'], ['3G', 7, 2, 'Gus’s kitchen'],
  // second
  ['2A', 0, 3, 'the Whitcombs’ sink'], ['2B', 1, 3, 'the Freemans'], ['2C', 2, 3, 'Bobby’s room'], ['2D', 3, 3, 'Miss Finch’s piano'],
  ['2E', 4, 3, 'the Marshes’ table'], ['2F', 5, 3, 'Mr. Poole’s blinds'], ['2G', 6, 3, 'Viktor’s bed'], ['2G', 7, 3, 'Viktor’s kitchen'],
  // ground
  ['1A', 0, 4, 'the Wozniaks’ front room'], ['1A', 1, 4, 'Stan’s workshop'], ['hall', 2, 4, 'the back door'], ['wash', 3, 4, 'the laundry room'],
  ['1B', 4, 4, 'the Reyeses’ kitchen'], ['1C', 5, 4, 'Lena’s room'], ['1D', 6, 4, 'Abe’s bed'], ['1D', 7, 4, 'Abe’s kitchen']
]
export const ROOMS = {}
plan.forEach(([flat, c, r, name], i) => {
  const wing = c > 5, door = flat === 'hall', [x, w] = wing ? WING[c - 6] : COLS[c], sill = sillOf(r)
  const k = wing ? wingK(x + w / 2) : 1
  // w is the opening in the picture; inner is the same width in the room's own units, which people and furniture use.
  const room = { id: `${'abcdefgh'[c]}${r}`, flat, c, r, name, wing, door, x: door ? x + 4 : x, w: door ? w - 8 : w, sill, h: door ? 104 : 108, k, zone: 8 + i }
  room.inner = room.w / k
  // Where a point u across and v up from the sill lands in the picture.
  room.at = wing ? (u, v) => [x + u * k, wy(x + u * k, sill + v)] : (u, v) => [room.x + u, sill + v]
  ROOMS[room.id] = room
})
export const ZONE = { wall: 0, roof: 1, yard: 2, ours: 3, wing: 4, sky: 5, plain: 6, front: 7, body: 128, snow: 53, snowRoof: 54, snowYard: 55, snowWing: 56 } // front: things hung before the wall. body: 128 and up, one for each person when they are outdoors
// The stairs: a window at each half landing, between the floors. c 8. Their zones come after the rooms'.
export const STAIR = { x: 1230, w: 36, lane: 8.5 }
for (let r = 0; r < 4; r++) { const room = { id: 's' + r, flat: 'stairs', c: 8, r, name: 'the stairs', wing: false, door: false, stairs: true, x: STAIR.x, w: STAIR.w, inner: STAIR.w, sill: sillOf(r) + FL / 2, h: 94, k: 1, zone: 48 + r }; room.at = (u, v) => [room.x + u, room.sill + v]; ROOMS[room.id] = room }
export const AGAIN = { d3: '#d98f7c', f1: '#e99a76', d2: '#7fb0a8', e3: '#e0b04e', f3: '#a7c4a0' } // rooms that somebody paints one day, and the colour they choose
export const PERSON = 64 // a room's zone + PERSON is the light on the people in it
