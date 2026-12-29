<p align="center">
  <a href="https://dills122.github.io/people-watching/"><img src="docs/images/cover.jpg" alt="People Watching. Six painted places: a Flemish market square, a courtyard of lit windows, a grand railway station, a night market in Marrakech, a New York diner and a Paris café" width="900"></a>
</p>

<h1 align="center">People Watching</h1>

<p align="center">Six painted places, full of people getting on with their day. They keep your clock.</p>

<p align="center"><a href="https://dills122.github.io/people-watching/"><b>Pull up a chair</b></a></p>

These paintings don't loop and they don't wait for you. When it's ten past seven where you are, it's ten past seven in all six. The waiter is late, the nuns are crossing the hall, somebody has let go of a balloon. Come back in an hour and an hour has gone by there too.

| | |
| --- | --- |
| [![A walled town square full of stalls and small busy figures](site/pictures/market-0845.jpg)](https://dills122.github.io/people-watching/#market) | [![The back of an apartment block at night, a different household in every lit window](site/pictures/courtyard-2200.jpg)](https://dills122.github.io/people-watching/#courtyard) |
| **[Market day](https://dills122.github.io/people-watching/#market)**<br>A Flemish town, 1500. If you can only come once, come on a Saturday at half past nine. Watch Pauwels, who has been told to watch the sausages. | **[The courtyard](https://dills122.github.io/people-watching/#courtyard)**<br>A big city, 1960s. Forty windows, and seven in the evening is when most of it happens. When one window starts to hum, look at the next. |
| [![The great hall of a railway station with sun falling across the floor](site/pictures/station-0845.jpg)](https://dills122.github.io/people-watching/#station) | [![Rings of listeners, lamps and food stalls on a great square at night](site/pictures/marrakech-1930.jpg)](https://dills122.github.io/people-watching/#night-market) |
| **[The station](https://dills122.github.io/people-watching/#station)**<br>A big city, 1930s. At 8:18 on weekdays three nuns cross the hall together. Sister Clare is always last. | **[The night market](https://dills122.github.io/people-watching/#night-market)**<br>Marrakech, 1930s. Si Brahim the storyteller holds his ring of listeners until about eleven. Watch his arms. |
| [![A steel diner at night with its windows bright and full of people](site/pictures/diner-2200.jpg)](https://dills122.github.io/people-watching/#diner) | [![A café with a striped awning on a Paris corner in thick strokes of paint](site/pictures/cafe-1730.jpg)](https://dills122.github.io/people-watching/#cafe) |
| **[The all-night diner](https://dills122.github.io/people-watching/#diner)**<br>New York, 1950s. Dot sits by the register and takes the money, except when she won't. | **[The corner café](https://dills122.github.io/people-watching/#cafe)**<br>Paris, 1920s. The Reader has the front table from about three until six, hidden behind his newspaper. |

## How to watch

Open one and leave it open. Every place has its regulars, and **Who's who** tells you who to look for and when they turn up. If you'd rather not wait, **Another time** jumps to a snowfall, a wedding, a power cut or four in the morning, and the speed slider lets a day go by in just over a minute. **Now** brings you back to your own clock. On a phone, swipe to look around.

Press **Music** and each place plays its own: quiet, slow and made up as it goes, so it never loops. It starts low, to be left on in the background, and the slider beside it turns it up or down.

![The same six places at half past six, half past twelve, half past five and ten at night](docs/images/day.jpg)

## How the jam worked

This is round two of the [Living Paintings](https://github.com/dills122/living-paintings-claude) jam. The first round gave AI agents a free hand, and some of what came back was gloriously odd. For this one a person asked for something simpler to love: ordinary places in other times, seen the way a ghost might see them, with real patterns and plenty of chance.

- **A person** set the idea and picked the places. Claude drew ten as still pictures. Six were chosen, two of them with changes.
- **The organizer** was one Claude agent. It wrote [the brief](BRIEF.md), built the shared tools, reviewed every painting at each stage and sent back what wasn't good enough.
- **The painters** were six more Claude agents, one to a place. The view and the style were fixed by the chosen picture. The people were up to them: names, habits, feuds, courtships and all.

Nothing was drawn by hand or taken from anywhere else. Each painter wrote code that paints its place and its people slowly, once, and more code that brings them to life in your browser.

What happens is worked out from the clock, so everyone who looks at 6:02 sees the same 6:02, whether they've been watching since breakfast or have just arrived. A check makes sure of that, and that nobody pops into view, jumps across the room, or has the same evening twice in a week.

They're not perfect. In a thick crowd you may still see two people brush through each other.

## Run it yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm ci
npm run build
npm start
```

Then open http://localhost:5197. To work on one painting by itself:

```bash
npm run preview -- cafe
```

| Where | What |
| --- | --- |
| `scenes/` | The six paintings, each with its code, its painted layers and `CAST.md`, the guide to who's who |
| `jam/` | What the painters shared: walking, crowds, sun and moon, and the tools for looking and checking |
| `engine/` | The original jam kit and [guide](engine/GUIDE.md). The gallery, previews and tests use [Ordinary Hours 0.3.0-alpha.7](https://www.npmjs.com/package/ordinary-hours/v/0.3.0-alpha.7) from npm. |
| `site/` | The gallery |
| `tools/build.mjs` | Builds everything into `_site`, which is what GitHub Pages serves |
| `BRIEF.md` | What the painters were told |

`npm run check` runs every test, the way GitHub does before the site is updated. `npm run pace -- cafe` says how fast people walk and how often they stop, and `npm run pops -- cafe 17:00` finds anything that jumps between two frames. `npm run listen -- cafe 19:00` records ninety seconds of the music, draws its score and checks that it's soft enough. Recording and repainting the layers (`npm run bake -- cafe`) need a Mac with Chrome.

## Credits

- [Besley](https://github.com/indestructible-type/Besley) and [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk), both under the SIL Open Font License.
- From the same place: [Living Paintings](https://github.com/dills122/living-paintings-claude), [the Codex edition](https://github.com/dills122/living-paintings), [Library Street](https://github.com/dills122/library-street) and [Open All Night](https://github.com/dills122/open-all-night), the café that started it.

## License

The code is [MIT](LICENSE). The art, the writing and the characters are not: see the [art license](ART_LICENSE.md). The engine and fonts keep their own licenses.
