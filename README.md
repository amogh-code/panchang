# Panchang

See how the sky sets the date of Diwali, Holi and about sixty other festivals.

**[Open it](https://amogh-code.github.io/panchang/)**. Built by Amogh Sai Krishnan. More at [All my cool projects](https://amogh-code.github.io/).

Drag the Moon, the Sun or the Earth. Press "Watch the sky choose" and the page finds the next Diwali from the motion of the Sun and Moon. Further down: slide along a lunar month, guess which day a festival falls on, switch the leap month off, sweep dusk round the globe, and follow Jupiter to the Kumbh Mela.

Everything is computed in the browser. No server, no build step, no libraries, no AI.

## How a date is found

1. `js/engine/astro.js` finds the Sun (VSOP87D), the Moon (ELP/MPP02) and the planets, with precession, nutation, Delta T and the Lahiri ayanamsa.
2. `js/engine/limbs.js` solves for the instant each tithi, nakshatra, yoga and karana begins.
3. `js/engine/horizon.js` finds sunrise, sunset and moonrise for a place.
4. `js/engine/calendar.js` names the lunar months, leap months included, and cuts the day into its parts.
5. `js/engine/festivals.js` holds one rule per festival: which tithi, which part of the day, and who wins a tie.

## Checks

| Against | Result |
| --- | --- |
| Government of India holiday lists, 2015 to 2027 | 435 of 440 dates |
| Rashtriya Panchang 1948 SE, end times over a year | 892 of 892 within 1 minute |
| Positional Astronomy Centre, 56 Moon phases | all within 0.6 minutes |
| NASA/JPL DE440, 1900 to 2100 | Sun within 0.07", Moon within 0.25" |
| Rashtriya Panchang, 53 sign entries of the Sun and planets | all within 2.5 minutes (one more left out: it sits 23 days from any crossing) |
| Rashtriya Panchang sunrise and sunset, four cities | within 1.5 minutes |

The page runs the first two and a third of the DE440 dates again each time it is opened. The rest:

```
node test/festivals.mjs
node test/festivals2.mjs
node test/almanac.mjs
node test/horizon.mjs
node test/sky.mjs
```

The five misses: Dol Yatra 2018, Makar Sankranti 2020, Naraka Chaturdashi 2021, Holika Dahan and Holi 2027.

## Limits

- Regions and temples keep different rules. This follows one common set.
- Ties for Mahavir Jayanti, Durga Saptami, Maha Navami and Onam are settled the way the official lists settle them, so those rows are fitted, not predicted.
- The official data was typed in from published pages. It is in `data-src/`.
- Festivals that wait for the Moon to be seen, such as Eid, are left out.
- Good from 1900 to 2100, outside the polar day and night.

## Run it

Serve the folder with any static server, for example `npx http-server`, and open it.

## Sources

VSOP87 (Bretagnon and Francou), ELP/MPP02 (Chapront and Francou), coefficients through the MIT-licensed `astronomia` package. Rashtriya Panchang, Positional Astronomy Centre, India Meteorological Department. Holiday memoranda, Department of Personnel and Training. JPL DE440 through Skyfield. Moon map: NASA Scientific Visualization Studio, Lunar Reconnaissance Orbiter. Stars: d3-celestial (BSD-3). Coastlines: Natural Earth. Type: Rozha One and Anek Latin (SIL Open Font License).

## The start page

`index.html` is the start page: what this is, how to use it, then Start. The project itself is `play.html` beside it. The start page is written by [`start/make.mjs`](https://github.com/amogh-code/amogh-code.github.io/tree/main/start) in the home page repo, so change it there. Links with a `?` or `#` skip straight to `play.html`.
