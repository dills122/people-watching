> This is what each painter was given, word for word. The approved picture (`concept/`), the scene's own page (`SCENE.md`) and the starter scene it mentions aren't in this repository.

# Living Paintings, round two: people

You are making one painting that never stops. It shows an ordinary place in another time, and whoever opens it is a ghost at the window: life goes on, people have jobs, habits and somewhere to be, and it's beautiful. Come back tomorrow and it has moved on without you.

The person this is for has seen and approved a still picture of your scene. It is in `concept/picture.png`. **That picture is the promise.** Your job is to bring it to life without losing what they liked. Your scene's own page is `SCENE.md`.

Round one went "a bit out there". This time the place, era, view and art style are fixed. What is yours is the people: who they are, what they do, how their days cross, and how chance changes it.

## What it must do

1. **Match the promise.** At the hour in the picture, on an ordinary day, your painting beside the concept should look like the same painting: composition, palette, light, figure quality and finish. Improve its weak spots. Never simplify it into flat clip art to make it move.
2. **Real time, all day and night.** One second is one second, and the place shares the viewer's clock: when it is 8 in the evening for them, it is 8 in the evening there. Evenings and weekends will be seen most, but someone may open it at any hour, so all 24 must be worth looking at: dawn, noon, dusk, lamplight, the quiet of 3 a.m. with one or two people still up. Light, shadows, sky, lamps and smoke follow the hour, season and weather.
3. **People you believe.** Everyone comes from somewhere, does something recognizable and goes somewhere. They walk at human speeds with feet that grip the ground, turn gradually, wait, sit, carry, talk in pairs, look at what interests them, and step around each other. Nobody appears or vanishes in the open. No loops anyone could spot, no marching in step, no clones side by side.
4. **Regulars worth coming back for.** The number is in `SCENE.md`. Each has a name, a job, a look you can recognize from the window, a routine, and things that go differently on different days.
5. **Stories that carry on.** At least four storylines run across days or weeks and change what can be seen: a courtship, a feud, a business growing, someone leaving, someone new. They follow from what happened, not from a fixed calendar.
6. **Patterns and chance.** You should be able to learn the place: rush hours, opening times, market days, Sundays, weather, seasons. And chance should keep breaking the pattern: who is late, who meets, what gets dropped, what a shower does to a crowd. A minute's watching should always hold at least one small event worth pointing at.
7. **Lasting marks.** Some things stay changed in the place itself.

Nothing surreal, no symbolism, no puzzle. No on-screen text, buttons or captions. Lettering on signs is fine. No real brands or real people, and don't copy a known painting or film frame. Ordinary people of every culture, drawn with respect. No sound for now.

## How to build it

The concept took 10 to 30 seconds to paint. It has to run at 60 frames a second. So **paint once, move live**:

- `concept/scene.js` and `concept/kit.js` hold the code that drew the concept. Use as much as you like.
- `bake.js` runs that kind of slow, beautiful painting ahead of time and saves the results to `assets/`: the empty place in layers (so people can pass behind things), its night and lamp versions, and sheets of figures in many poses and steps in the scene's own style. Everything still comes from your own code.
- `index.js` puts them together live. Canvas 2D, WebGL 2 by hand, `three` 0.185.1 and `pixi.js` 8.24.0 are all available. WebGL is usually right for hundreds of figures, relighting and weather.
- `world.js` decides who is where and why. It has no drawing in it.

Start by reading `scenes/starter/`. It is deliberately ugly and shows how every part connects. Then read `jam/people.js` and `jam/runtime.js`.

### The clock and the story

`engine/` is Living Timeline 0.3.0-alpha.3. Its guide is `engine/GUIDE.md`. The starter wires in both halves:

- **`days`** is the daily story model. `step(state, day, { random, local })` runs once per day in order, may change `state` (friendships, money, who has moved away), and returns the day's plan. Decide the day's weather here so people can react to it. The plan reaches you as `frame.today` and `frame.yesterday`.
- **`rules`**, `plan`, `signals` and `initial` are the engine's own timed events: showers, a dropped tray, a train coming in. Lasting results go in `frame.state`.

A story day runs from 04:00 to 04:00, so a late night belongs to one day. `frame.local` has the hour, weekday, month and so on. The place has history: the story began on `epoch`, about two months before anyone looks.

Everything must follow from the seed and the clock. Never use `Math.random()`, `Date.now()` or anything remembered between frames to decide what happens. Opening the page at 6:02 must show exactly what someone watching since breakfast sees at 6:02.

`jam/people.js` has tested helpers: `streets` and `schedule` for regulars, `crowd` for passers-by, `spread` so nobody walks through anybody, `curve` for daily rhythms and `dice` for stable randomness. `jam/sun.js` gives the sun and moon. Use them, or write better ones in your own folder.

Drive legs from the distance walked, not from time. That is what stops feet sliding.

### `cast(frame)`

`world.js` exports `cast(frame)`: everyone who can be seen, as `{ id, x, y, edge }` plus whatever you need for drawing. The drawing and the checks read the same list. `edge` is true only where appearing or vanishing is natural: a door, a corner, the frame's edge, behind a stall.

## Commands

Use Node 22.23.3: put `fnm exec --using=22.23.3` in front of each command. `ID` is your scene's folder name.

| Command | What it does |
| --- | --- |
| `npm run bake -- ID [only]` | Paints and saves your layers and figures. `only` reaches your `bake({ save, only })` |
| `npm run look -- ID still 18:30` | One full still |
| `npm run look -- ID crop 18:30 x y w h` | An enlarged part, in 1600 x 900 units |
| `npm run look -- ID day` | Twelve stills, every two hours, on one sheet |
| `npm run look -- ID move 18:30 x y w h [gap ms] [day]` | Twelve moments of one part. This is how you check walking |
| `npm run look -- ID phone 18:30` | How it looks on a phone |
| `npm run look -- ID speed 18:30 [day]` | Load time and drawing cost, including the graphics card |
| `npm run check -- ID` | Same instant always the same, nobody teleports, days differ |

Look at your work with the Read tool after every change that shows, and judge it as someone seeing it cold.

## Limits

- First picture within 3 seconds on this Mac, drawing under 8 ms at the busiest hour at 1600 x 900 doubled, script memory under 400 MB, `assets/` under 20 MB.
- Fills any window without stretching. On a tall phone, show the liveliest part. With `motion: 'reduced'`, keep people going and drop flicker, shake and fast weather.
- `dispose()` releases everything. Stop when `signal` aborts.
- Work only in `scenes/ID/` and `runs/`. Leave `engine/`, `jam/`, `concept/` and `scenes/starter/` alone, and report a fault in them rather than patching around it. Don't install anything, publish anything, contact anyone or look at the other scenes' folders. Commit to this folder's own git as you go.
- Other scenes are being made on this machine at the same time. Run one bake or look at a time.

## Two stops

**Stop 1: the still and the light.** The place and its people drawn in the live renderer, matching the concept at its hour, with light working round the clock. People may stand still. Hand back.

**Stop 2: an ordinary hour.** Everyone moving, all regulars on their daily rounds, storylines running, checks passing. Hand back.

Then finish: polish what the review found, weather, seasons, nights, phone, speed, and `CAST.md`.

`CAST.md` is for visitors: each regular's name, how to spot them, what they usually do and when, plus the patterns to learn and what chance can do. No spoilers for how storylines end.

At each stop, reply in plain words: what works, what is weak, what you would do next, which stills to look at with full paths, and the output of `check` and `speed`. Be blunt about what's weak. The reviewer will look closely, and a known fault is cheap while a hidden one is not.
