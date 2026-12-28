// Everyone who lives here. S is their height in picture units, hr how large the head is for it.
import { SK, INK, CREAM, BUTTER, MUST, HOT, PINK, TURQ, TEAL, DEEP, PLUM, OLIVE, WHITE, BLUE } from './art.js'
const KID = { hr: .212, kid: 1 }, TEEN = { hr: .186, kid: 1 }, F = { fem: 1 }, bare = { legs: 'bare', sock: WHITE }
export const PEOPLE = {
  // 5A
  artie: { name: 'Artie Feldman', flat: '5A', job: 'student, forever finishing a thesis', S: 112, sk: SK[0], hair: 'crew', hc: '#5a3524', glass: 1, top: BLUE, slv: 1, vneck: WHITE, bot: '#4a4030' },
  // 5B
  odessa: { name: 'Odessa Grant', flat: '5B', job: 'night nurse; grows a garden on the fire escape', S: 108, ...F, sk: SK[4], hair: 'afro', hc: '#1c1519', top: WHITE, topPat: ['dots', HOT, .055], bot: TEAL, skirt: .33, flare: .16, swing: .02, slv: .5, shoe: MUST },
  // 5C
  vera: { name: 'Vera Halloran', flat: '5C', job: 'painter', S: 108, ...F, sk: SK[1], hair: 'scarf', scarf: HOT, top: '#f2d9a8', slv: .85, bot: DEEP },
  // 5D
  morris: { name: 'Morris Lindauer', flat: '5D', job: 'retired tailor', S: 108, sk: SK[0], hair: 'bald', hc: '#efe6da', glass: 1, tash: '#efe6da', top: '#8a5a44', slv: 1, vneck: WHITE, belly: .03, bot: DEEP },
  esther: { name: 'Esther Lindauer', flat: '5D', job: 'keeps the score', S: 102, ...F, sk: SK[5], hair: 'bun', hc: '#d9d2cc', top: PLUM, slv: .85, bot: PLUM, skirt: .3 },
  // 5E
  frank: { name: 'Frank Becker', flat: '5E', job: 'bus driver, first shift', S: 112, sk: SK[0], hair: 'short', hc: '#5a3a2a', tash: '#5a3a2a', top: '#5a6f84', slv: .85, bot: DEEP, belly: .02 },
  irene: { name: 'Irene Becker', flat: '5E', job: 'minds the house and the telephone chain', S: 105, ...F, sk: SK[0], hair: 'flip', hc: '#8a4a2c', top: '#b5584a', bot: '#b5584a', skirt: .32, slv: .5 },
  carol: { name: 'Carol Becker', flat: '5E', job: 'fifteen; owns the radio', S: 96, ...F, ...TEEN, sk: SK[0], hair: 'pony', hc: '#a8552a', top: CREAM, topPat: ['upright', TEAL, .05], bot: TEAL, slv: .5 },
  peggy: { name: 'Peggy Becker', flat: '5E', job: 'ten; hula hoop', S: 84, ...F, ...KID, ...bare, sk: SK[1], hair: 'braids', hc: '#7a3f22', rib: TEAL, top: WHITE, topPat: ['level', HOT, .058], bot: DEEP, skirt: .16, flare: .13, slv: .5 },
  // 4A
  carmen: { name: 'Carmen Rosario', flat: '4A', job: 'new mother', S: 108, ...F, sk: SK[2], hair: 'bun', hc: '#2a1c22', top: PINK, bot: PINK, skirt: .36, flare: .1, slv: 1 },
  angel: { name: 'Ángel Rosario', flat: '4A', job: 'drives a cab, evenings', S: 112, sk: SK[2], hair: 'slick', hc: '#1f171c', tash: '#1f171c', top: OLIVE, slv: .85, bot: '#4a3a3a', belt: INK },
  // 4B
  kath: { name: 'Kath Malone', flat: '4B', job: 'waits tables', S: 106, ...F, sk: SK[0], hair: 'bob', hc: '#b5582c', top: '#6f9a7a', bot: '#6f9a7a', skirt: .3, slv: .5, apron: WHITE },
  denny: { name: 'Denny Malone', flat: '4B', job: 'thirteen; comic books', S: 96, ...TEEN, sk: SK[0], hair: 'crew', hc: '#b5662e', top: '#5f8f88', bot: '#3f5a74', slv: .5, shoe: WHITE },
  nora: { name: 'Nora Malone', flat: '4B', job: 'nine; best jumper in the yard', S: 78, ...F, ...KID, ...bare, sk: SK[0], hair: 'braids', hc: '#b5662e', rib: TEAL, top: HOT, bot: HOT, skirt: .22, flare: .2, slv: .5 },
  teddy: { name: 'Teddy Malone', flat: '4B', job: 'seven; listens to the trumpet next door', S: 76, ...KID, sk: SK[0], hair: 'short', hc: '#c9772e', top: CREAM, topPat: ['level', HOT, .06], slv: .5, bot: '#4a5a6a' },
  // 4C
  clay: { name: 'Clay Tibbs', flat: '4C', job: 'plays trumpet at a club', S: 112, sk: SK[4], hair: 'short', hc: '#1a1318', top: WHITE, slv: .85, tie: DEEP, bot: '#39424e', hat: 'fedora', hatc: '#c98a3f', band: INK, shoe: INK },
  // 4D
  ray: { name: 'Ray Montoya', flat: '4D', job: 'sells shoes, lives to dance', S: 111, sk: SK[2], hair: 'slick', hc: '#1f171c', top: WHITE, slv: .85, bot: DEEP, belt: INK, shoe: INK },
  julian: { name: 'Julian Montoya', flat: '4D', job: 'eleven; piano, under protest', S: 84, ...KID, sk: SK[2], hair: 'short', hc: '#2a1a1e', top: WHITE, slv: .5, susp: HOT, bot: DEEP, shoe: '#7a3f2c' },
  // 4E
  sal: { name: 'Sal Marchetti', flat: '4E', job: 'presses shirts for half the block', S: 112, sk: SK[1], hair: 'bald', hc: '#4a2f26', tash: '#4a2f26', top: WHITE, slv: 0, bot: '#5a4a3c', belly: .035, susp: HOT },
  // 4F
  dee: { name: 'Dee Baptiste', flat: '4F', job: 'knows everybody’s news', S: 108, ...F, sk: SK[3], hair: 'bouffant', hc: '#241a20', top: '#3f7f86', topPat: ['dots', CREAM, .055], bot: '#2f5a5c', skirt: .31, slv: .5 },
  curtis: { name: 'Curtis Baptiste', flat: '4F', job: 'sixteen; dances on the roof', S: 98, ...TEEN, sk: SK[3], hair: 'short', hc: '#241a20', top: HOT, bot: BLUE, slv: .55, shoe: CREAM },
  yvette: { name: 'Yvette Baptiste', flat: '4F', job: 'ten; turns the rope', S: 84, ...F, ...KID, ...bare, sk: SK[2], hair: 'bob', hc: '#2a1a1e', top: '#f0b7a0', bot: PLUM, skirt: .24, slv: .5 },
  // 4G
  betty: { name: 'Betty Novak', flat: '4G', job: 'types from home; talks across the corner', S: 105, ...F, sk: SK[0], hair: 'scarf', scarf: HOT, hc: '#8a4a2c', top: MUST, slv: .5, bot: '#7a4a55', skirt: .3 },
  // 3A
  harold: { name: 'Harold Jensen', flat: '3A', job: 'sells insurance, watches westerns', S: 110, sk: SK[0], hair: 'short', hc: '#4a3226', top: '#c7dcd6', slv: .85, bot: PLUM },
  mae: { name: 'Mae Jensen', flat: '3A', job: 'popcorn and curlers', S: 102, ...F, sk: SK[5], hair: 'curlers', hc: '#8a4a2c', top: PINK, bot: PINK, skirt: .3, slv: .85 },
  // 3B
  james: { name: 'James Whitfield', flat: '3B', job: 'runs an elevator; night school', S: 112, sk: SK[4], hair: 'short', hc: '#1c1519', top: WHITE, slv: 1, bot: '#3f4650', belt: INK, tie: HOT },
  // 3C
  rosa: { name: 'Rosa Delgado', flat: '3C', job: 'seamstress with a growing trade', S: 106, ...F, sk: SK[2], hair: 'bun', topbun: 1, hc: '#2a1a1e', glass: 1, top: PLUM, slv: .85, bot: PLUM, skirt: .3 },
  // 3D
  paul: { name: 'Paul Ferrante', flat: '3D', job: 'bookkeeper', S: 110, sk: SK[1], hair: 'slick', hc: '#33211f', top: WHITE, slv: .85, tie: TEAL, bot: DEEP },
  lucia: { name: 'Lucia Ferrante', flat: '3D', job: 'cooks for five, often seven', S: 106, ...F, sk: SK[1], hair: 'flip', hc: '#6a3420', top: '#5f8f88', bot: '#5f8f88', skirt: .3, slv: .5, apron: WHITE },
  nonna: { name: 'Assunta Ferrante', flat: '3D', job: 'Nonna', S: 98, ...F, sk: SK[5], hair: 'bun', hc: '#e2dcd4', glass: 1, top: PLUM, slv: 1, bot: PLUM, skirt: .3 },
  marco: { name: 'Marco Ferrante', flat: '3D', job: 'ten; always hungry', S: 86, ...KID, sk: SK[1], hair: 'short', hc: '#5a2f20', top: TURQ, slv: .5, bot: '#4a5a6a' },
  gina: { name: 'Gina Ferrante', flat: '3D', job: 'seven; never eats it', S: 80, ...F, ...KID, ...bare, sk: SK[1], hair: 'pony', hc: '#5a2f20', top: HOT, bot: DEEP, skirt: .2, slv: .5 },
  // 3E
  gloria: { name: 'Gloria Stein', flat: '3E', job: 'auditions by day, telephone by night', S: 106, ...F, sk: SK[0], hair: 'beehive', hc: '#c98a34', top: HOT, bot: INK, slv: .5 },
  // 3F
  loretta: { name: 'Loretta Banks', flat: '3F', job: 'sings while she cooks', S: 106, ...F, sk: SK[4], hair: 'short', hc: '#1c1519', top: MUST, bot: MUST, skirt: .3, slv: .5, apron: WHITE },
  walter: { name: 'Walter Banks', flat: '3F', job: 'subway motorman', S: 113, sk: SK[4], hair: 'short', hc: '#1c1519', tash: '#1c1519', top: '#54697e', slv: .85, bot: '#2f3a4c' },
  denise: { name: 'Denise Banks', flat: '3F', job: 'eleven; counts the skips', S: 84, ...F, ...KID, ...bare, sk: SK[4], hair: 'pony', hc: '#1c1519', rib: HOT, top: BUTTER, bot: TEAL, skirt: .24, slv: .5 },
  junior: { name: 'Junior Banks', flat: '3F', job: 'one', S: 58, hr: .25, kid: 1, sk: SK[4], hair: 'afro', hc: '#1c1519', top: WHITE, slv: .5 },
  // 3G
  gus: { name: 'Gus Pappas', flat: '3G', job: 'short-order cook, dawn shift', S: 108, sk: SK[1], hair: 'bald', hc: '#4a2f26', glass: 1, top: WHITE, slv: 0, belly: .04, bot: '#5a4a3c' },
  // 2A
  ned: { name: 'Ned Whitcomb', flat: '2A', job: 'newly married, dries', S: 113, sk: SK[0], hair: 'short', hc: '#3a2523', glass: 1, top: CREAM, topPat: ['check', '#c98a6c', .055], slv: .85, bot: DEEP },
  alice: { name: 'Alice Whitcomb', flat: '2A', job: 'newly married, washes', S: 104, ...F, sk: SK[0], hair: 'bob', hc: '#b5662e', top: '#5f8f88', bot: '#5f8f88', skirt: .3, slv: .4, apron: WHITE },
  // 2B
  hattie: { name: 'Hattie Freeman', flat: '2B', job: 'takes in washing', S: 106, ...F, sk: SK[3], hair: 'scarf', scarf: MUST, hc: '#241a20', top: '#c9553c', bot: '#c9553c', skirt: .32, slv: .5 },
  ruthie: { name: 'Ruthie Freeman', flat: '2B', job: 'fourteen; the other end of the sheet', S: 94, ...F, ...TEEN, sk: SK[3], hair: 'pony', hc: '#241a20', top: WHITE, bot: DEEP, skirt: .24, slv: .5 },
  dolly: { name: 'Dolly Freeman', flat: '2B', job: 'eight; bubbles', S: 80, ...F, ...KID, ...bare, sk: SK[3], hair: 'braids', hc: '#1c1519', rib: MUST, top: HOT, bot: HOT, skirt: .2, flare: .14, slv: .5 },
  // 2C
  bobby: { name: 'Bobby Olsen', flat: '2C', job: 'nine; model aeroplanes', S: 82, ...KID, sk: SK[1], hair: 'crew', hc: '#8a4a26', top: WHITE, topPat: ['level', TEAL, .065], slv: .5, bot: '#5a4a3c' },
  june: { name: 'June Olsen', flat: '2C', job: 'types for a hospital', S: 104, ...F, sk: SK[1], hair: 'bouffant', hc: '#8a4a26', top: '#8fb9b0', bot: '#3f5a64', skirt: .28, slv: .85 },
  // 2D
  finch: { name: 'Adelaide Finch', flat: '2D', job: 'piano teacher', S: 108, ...F, sk: SK[0], hair: 'bouffant', hc: '#8d8792', glass: 1, top: '#3f6f7a', bot: '#3f6f7a', skirt: .34, flare: .09, slv: 1, vneck: WHITE },
  // 2E
  helen: { name: 'Helen Marsh', flat: '2E', job: 'clerk at the library', S: 104, ...F, sk: SK[1], hair: 'flip', hc: '#3a2220', top: TURQ, bot: TURQ, skirt: .3, slv: .5 },
  susie: { name: 'Susie Marsh', flat: '2E', job: 'eight on the picture’s own evening', S: 82, ...F, ...KID, ...bare, sk: SK[1], hair: 'braids', hc: '#3a2220', top: WHITE, bot: PINK, skirt: .2, slv: .5 },
  // 2F
  poole: { name: 'Leonard Poole', flat: '2F', job: 'night proofreader, seldom seen', S: 109, sk: SK[0], hair: 'bald', hc: '#8d8792', glass: 1, top: OLIVE, slv: 1, vneck: CREAM, bot: '#4a4030' },
  // 2G
  viktor: { name: 'Viktor Hrabal', flat: '2G', job: 'docks by day, letters home at night', S: 113, sk: SK[0], hair: 'slick', hc: '#241c28', top: '#5a6a78', slv: .85, bot: '#3a3f4c' },
  // 1A
  stan: { name: 'Stan Wozniak', flat: '1A', job: 'the super', S: 109, sk: SK[1], hair: 'short', hc: '#8d8792', hat: 'cap', hatc: '#3f5a64', tash: '#6d6672', top: '#5d7fa0', slv: .85, bot: '#3f5a74', belly: .04, susp: MUST, shoe: '#5a3428' },
  dot: { name: 'Dot Wozniak', flat: '1A', job: 'the super’s wife, and his superior', S: 106, ...F, sk: SK[0], hair: 'curlers', hc: '#8a5a3c', top: PINK, bot: PINK, skirt: .35, flare: .11, slv: .85, belly: .03, apron: WHITE },
  // 1B
  pilar: { name: 'Pilar Reyes', flat: '1B', job: 'grandmother; soup', S: 98, ...F, sk: SK[2], hair: 'bun', hc: '#c9c2bc', top: '#4f7f88', bot: '#4f7f88', skirt: .33, slv: .85, apron: CREAM },
  anita: { name: 'Anita Reyes', flat: '1B', job: 'sixteen; dances on the roof', S: 94, ...F, ...TEEN, sk: SK[2], hair: 'bob', hc: '#201820', top: BUTTER, bot: DEEP, skirt: .2, flare: .16, slv: .45, legs: 'bare', shoe: WHITE, sock: WHITE },
  // 1C
  lena: { name: 'Lena Kovacs', flat: '1C', job: 'sells cinema tickets, lives to dance', S: 108, ...F, sk: SK[1], hair: 'pony', hc: '#4a2a1e', rib: TEAL, top: BUTTER, bot: BUTTER, skirt: .27, flare: .28, pat: ['dots', HOT, .055], slv: .3, belt: HOT, shoe: HOT },
  // 1D
  abe: { name: 'Abe Sorkin', flat: '1D', job: 'pigeons', S: 106, sk: SK[0], hair: 'bald', hc: '#e9e2d6', hat: 'cap', hatc: '#6b5a4a', tash: '#e9e2d6', top: '#7a8a78', slv: 1, bot: PLUM, belly: .02, vneck: WHITE },
  // Viktor's wife and boy, when their papers come through; and whoever takes 2F after Mr. Poole
  milena: { name: 'Milena Hrabal', flat: '2G', later: 1, job: 'Viktor’s wife; was a teacher', S: 105, ...F, sk: SK[1], hair: 'scarf', scarf: TURQ, hc: '#5a3524', top: '#a85a4a', bot: '#5a4a5a', skirt: .32, slv: .85 },
  pavel: { name: 'Pavel Hrabal', flat: '2G', later: 1, job: 'nine; six years without his father', S: 81, ...KID, sk: SK[1], hair: 'short', hc: '#8a5a34', top: '#c9a25e', slv: .85, bot: '#4a4a5a', shoe: '#6a3f2c' },
  nell: { name: 'Nell Avery', flat: '2F', later: 1, job: 'photographs for a newspaper', S: 107, ...F, sk: SK[3], hair: 'afro', hc: '#241a20', top: MUST, bot: DEEP, slv: .85, shoe: HOT },
  // people whose work brings them
  post: { name: 'Mr. Ochoa', guest: 1, job: 'postman', S: 109, sk: SK[2], hair: 'short', hc: '#4a4650', hat: 'cap', hatc: '#3f5570', top: '#6f8aa4', slv: .5, bot: '#3f5570' },
  milk: { name: 'Lew', guest: 1, job: 'milkman', S: 110, sk: SK[0], hair: 'short', hc: '#6a3a24', hat: 'cap', hatc: WHITE, top: WHITE, slv: .85, bot: '#4a5a6a' },
  grocer: { name: 'Tito', guest: 1, job: 'delivers for the grocer', S: 97, ...TEEN, sk: SK[2], hair: 'slick', hc: '#1f171c', top: CREAM, slv: .5, bot: '#4a5a6a', apron: WHITE, shoe: WHITE },
  sills: { name: 'Bernard', guest: 1, job: 'washes windows', S: 111, sk: SK[4], hair: 'short', hc: '#1c1519', hat: 'cap', hatc: MUST, top: '#8fb0a8', slv: .5, bot: '#4a4a5a', belt: '#7a3f2c' },
  fixer: { name: 'Mr. Kim', guest: 1, job: 'mends radios and televisions', S: 106, sk: SK[1], hair: 'slick', hc: '#241c28', glass: 1, top: '#8a7a5a', slv: 1, bot: DEEP },
  grinder: { name: 'Old Carlo', guest: 1, job: 'sharpens knives', S: 104, sk: SK[1], hair: 'bald', hc: '#d9d2cc', hat: 'cap', hatc: '#6b5a4a', tash: '#d9d2cc', top: '#7a5a5a', slv: .85, bot: '#4a4030', apron: '#6a4a34' },
  player: { name: 'Ignacy', guest: 1, job: 'plays for coins', S: 108, sk: SK[0], hair: 'short', hc: '#8d8792', hat: 'fedora', hatc: '#5a4a4a', band: HOT, tash: '#8d8792', top: CREAM, slv: 1, vneck: 1, bot: '#4a3a4a' },
  // guests who come up from the street for a party
  raymond: { name: 'Raymond', guest: 1, job: 'Susie’s friend from school', S: 84, ...KID, sk: SK[3], hair: 'short', hc: '#1c1519', top: CREAM, slv: .5, bot: DEEP },
  eddie: { name: 'Eddie', guest: 1, job: 'Susie’s friend from school', S: 83, ...KID, sk: SK[0], hair: 'crew', hc: '#c9772e', top: HOT, slv: .5, bot: '#3f5a74' },
  // friends and relations, some evenings
  vince: { name: 'Vince', guest: 1, job: 'Paul’s cousin; never loses', S: 112, sk: SK[1], hair: 'slick', hc: '#241c28', tash: '#241c28', top: PLUM, slv: 1, bot: '#39424e', hat: 'fedora', hatc: '#4a4650', band: INK, shoe: INK },
  otto: { name: 'Otto', guest: 1, job: 'dominoes, and second trumpet on Thursdays', S: 110, sk: SK[3], hair: 'short', hc: '#4a4650', glass: 1, top: OLIVE, slv: .85, bot: DEEP, hat: 'cap', hatc: '#6b5a4a' },
  flo: { name: 'Aunt Flo', guest: 1, job: 'Lucia’s aunt; brings a cake', S: 103, ...F, sk: SK[1], hair: 'beehive', hc: '#8a4a2c', top: TURQ, topPat: ['dots', WHITE, .055], bot: TURQ, skirt: .32, slv: .5 },
  bert: { name: 'Uncle Bert', guest: 1, job: 'Flo’s husband; tells the one about the mule', S: 110, sk: SK[0], hair: 'bald', hc: '#8d8792', glass: 1, top: '#c9a25e', slv: 1, tie: HOT, bot: '#4a4030', belly: .035 },
  hugo: { name: 'Hugo', guest: 1, job: 'dances; nobody knows what else', S: 112, sk: SK[4], hair: 'short', hc: '#1c1519', top: MUST, slv: .5, bot: '#4a3a4a', belt: INK, shoe: INK },
  tess: { name: 'Tess', guest: 1, job: 'dances with Hugo', S: 106, ...F, sk: SK[2], hair: 'bob', hc: '#241a20', top: TEAL, bot: TEAL, skirt: .27, flare: .26, pat: ['dots', CREAM, .055], slv: .3, shoe: HOT },
  ines: { name: 'Ines', guest: 1, job: 'sits for Vera, and stays for supper', S: 108, ...F, sk: SK[3], hair: 'bun', hc: '#1c1519', top: HOT, bot: PLUM, skirt: .34, slv: .3 },
  // the van
  sid: { name: 'Big Sid', guest: 1, job: 'moves furniture', S: 116, sk: SK[0], hair: 'crew', hc: '#6a3a24', tash: '#6a3a24', top: '#8f4a40', slv: .5, bot: '#3f4a58', belly: .035, belt: '#3a2a24' },
  lon: { name: 'Lon', guest: 1, job: 'moves the other end of it', S: 108, sk: SK[4], hair: 'short', hc: '#1c1519', hat: 'cap', hatc: TEAL, top: CREAM, slv: .5, bot: '#3f4a58' }
}
Object.entries(PEOPLE).forEach(([id, p], i) => { p.id = id; p.seed = 11 + i * 17 })
