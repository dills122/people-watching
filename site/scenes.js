// The six paintings. `focus` is where a phone looks first, from 0 (left) to 1 (right).
// `times` are hours worth seeing on any day. `days` are moments on one particular day of the story: [name, what happens, day, clock].
export const scenes = [
  {
    id: 'market', slug: 'market', title: 'Market day', place: 'A Flemish town, 1500', focus: .42,
    look: 'If you can only come once, come on a Saturday at half past nine. Watch Pauwels, who has been told to watch the sausages.',
    alt: 'A walled town square seen from the rooftops, with stalls, a fountain and a crowd of small busy figures.',
    times: [['Dawn', '06:15'], ['Morning market', '09:30'], ['Noon', '12:15'], ['Late sun', '16:30'], ['Firelight', '19:30'], ['The night watch', '03:00']],
    days: [
      ['Saturday market', 'The whole town is out', 62, '09:28'], ['Windy morning', 'A gust brings an awning down', 59, '09:50'], ['Puppet show', 'A striped booth near the front', 59, '11:20'],
      ['The big wedding', 'And a market around it', 104, '09:28'], ['Rainy night', 'Everybody under the awnings', 102, '19:15'], ['Snowy Saturday', 'The market goes on', 111, '09:30'], ['Snow by firelight', 'Christmas evening', 141, '19:45']
    ]
  },
  {
    id: 'courtyard', slug: 'courtyard', title: 'The courtyard', place: 'A big city, 1960s', focus: .4,
    look: 'Forty windows, and seven in the evening is when most of it happens. Sound can be seen: when one window starts to hum, look at the next.',
    alt: 'The back of a brick apartment block with some forty lit windows, a different household busy in each.',
    times: [['Early', '07:30'], ['Morning', '10:40'], ['After school', '15:30'], ['Supper time', '19:30'], ['Lamps going out', '22:15'], ['One window lit', '03:00']],
    days: [
      ['Fourth of July', 'Fireworks over the roofs', 70, '21:00'], ['Summer storm', 'Watch the washing lines', 90, '19:01'], ['Autumn', 'Stan has views on leaves', 180, '16:30'],
      ['First snow', 'Just as the lamps come on', 224, '14:26'], ['Deep snow', 'Stan digs a path', 226, '17:20'], ['Christmas Eve', 'A light in every window', 243, '19:00']
    ]
  },
  {
    id: 'station', slug: 'station', title: 'The station', place: 'A big city, 1930s', focus: .43,
    look: 'At 8:18 on weekdays three nuns cross the hall together. Sister Clare is always last.',
    alt: 'The great hall of an Art Deco railway station, with tall windows, a clock and hundreds of travellers.',
    times: [['First trains', '06:00'], ['Morning rush', '08:18'], ['Midday', '12:30'], ['Going home', '17:30'], ['Evening', '20:15'], ['Washing the floor', '03:00']],
    days: [
      ['Late train', 'A crowd gathers under the board', 58, '20:48'], ['Sun through fog', 'The hall fills with light', 61, '08:50'], ['Spring shower', 'Umbrellas come down at the door', 62, '17:55'], ['Sunday band', 'The porters play and people dance', 63, '19:15'],
      ['Easter Sunday', 'Lilies in the middle of the hall', 77, '11:10'], ['Summer storm', 'Lightning on the floor', 177, '15:45'], ['Christmas', 'The tree is up', 329, '18:50'], ['Snowed in', 'Everyone sleeps on their luggage', 371, '23:58']
    ]
  },
  {
    id: 'marrakech', slug: 'night-market', title: 'The night market', place: 'Marrakech, 1930s', focus: .62,
    look: 'Si Brahim the storyteller holds his ring of listeners from a little after four until about eleven. Watch his arms.',
    alt: 'The great square of Marrakech at night from a café roof, with rings of listeners, food stalls, lamps and smoke.',
    times: [['Dawn', '06:20'], ['Morning', '09:30'], ['Stalls going up', '16:15'], ['Dusk', '18:20'], ['The great hours', '20:30'], ['The watchman', '01:00']],
    days: [
      ['First rain', 'Everyone runs for cover', 62, '17:48'], ['After the rain', 'The square turns into a mirror', 62, '18:22'], ['Rope walkers', 'Nine metres up, against the sky', 65, '17:49'],
      ['Dust wind', 'The air turns the colour of the walls', 82, '12:30'], ['Cold night', 'Out come the blankets', 97, '21:00'], ['The wedding', 'Drums, lanterns and somebody riding', 133, '20:24']
    ]
  },
  {
    id: 'diner', slug: 'diner', title: 'The all-night diner', place: 'New York, 1950s', focus: .42,
    look: 'Dot sits by the register and takes the money, except when she won’t.',
    alt: 'A stainless-steel diner under an elevated railway at night, its windows bright and full of people.',
    times: [['Four in the morning', '04:00'], ['Breakfast', '07:20'], ['Lunch', '12:30'], ['Low sun', '16:00'], ['Supper', '19:10'], ['Late', '23:30']],
    days: [
      ['Power cut', 'Out come the candles', 59, '23:48'], ['A dance', 'Two people by the coat rail', 75, '19:42'], ['Snowy evening', 'It settles on the sign', 99, '18:40'],
      ['Snowed in', 'Nobody can get home', 99, '01:30'], ['Christmas lights', 'Strung along the front', 103, '18:40'], ['July', 'The jackets come off', 310, '13:20']
    ]
  },
  {
    id: 'cafe', slug: 'cafe', title: 'The corner café', place: 'Paris, 1920s', focus: .47,
    look: 'The Reader has the front table from about three until six, hidden behind his newspaper. The pigeons know the baker’s boy.',
    alt: 'A café with a red and white awning on a Paris corner, painted in thick strokes, with waiters, regulars and passers-by.',
    times: [['Morning', '08:15'], ['Lunch', '12:55'], ['Golden hour', '17:00'], ['Dusk', '19:00'], ['Dinner', '20:38'], ['Late', '22:25'], ['Chairs on tables', '03:15']],
    days: [
      ['The lost balloon', 'Small hands do not always hold on', 25, '16:57'], ['Rainbow after rain', 'Look between the trees', 57, '16:05'], ['Golden trees', 'And hot chestnuts', 75, '11:18'], ['Snowman', 'Deep snow, gold windows', 131, '18:30'],
      ['Christmas Eve', 'First snow, and a visitor in red', 137, '17:40'], ['Carnival', 'Everyone is in the wrong clothes', 204, '15:34'], ['Bastille Day', 'Lanterns, dancing, fireworks', 339, '23:20']
    ]
  }
]
export const slug = name => name.normalize('NFD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/\s+/g, '-')

// '#cafe/the-lost-balloon' is a painting and one of its moments. '#cafe' alone is the painting now.
export function find(hash) {
  const [id, name] = hash.replace(/^#/, '').split('/'), scene = scenes.find(s => s.slug === id)
  if (!scene) return null
  const day = scene.days.find(d => slug(d[0]) === name), time = scene.times.find(t => slug(t[0]) === name)
  return { scene, moment: day ? { name: day[0], day: day[2], clock: day[3] } : time ? { name: time[0], clock: time[1] } : null }
}
