# Claude Snow Day

Tampermonkey script for `claude.ai/new`: keeps the December 2026 snow effect after Anthropic retires it.
Shared rules: `../CLAUDE.md`. Clean-room rewrite: never paste Anthropic's bundle code in here.

- **Stands aside for the native snow.** `button[aria-label="Turn snow off"]` present = native snow is running → script idles and hides its button. Label "Turn snow on" or no button → script runs. The labels are English only.
- **Native timings matched:** 10 px coat (tau 38 s), deep drift ~78 px (tau 360 s), ground snow from 600 s on the page (tau 1080 s) to ~22 % of page height, wind/storm after 5 idle minutes. All in `CFG`.
- `main` on claude.ai is a containing block for `position: fixed` (canvas landed at x=298, main at 288), so `measure()` corrects each canvas by its measured offset. Don't replace with plain left/top.
- **Never make the canvas the first child of `main`:** claude.ai sets `padding-top` (138 px) on the first child to centre the message box; taking that slot shifts both the snow and the box.
- The page can hold two `main`s; use `card.closest('main')`.
- Ground snow is capped under controls near the bottom edge (`findRoom`/`roomAt`), or it buries the white "Recents" link. That link is outside the card's `main`: search the whole document. Not re-measured while the page is scrolled.
- **Sweeping never moves snow ahead of the pointer** (user, 2026-12-23; pushing it, even capped, made waves). As in the original: the pointer digs a trench (`dig`/`cave`), and 44 px of steady sweep (<= 600 px/s) through the message box's snow rolls up a ball that is pushed along and grows (`gather`, `pushed`). Bottom snow is only dug, no ball.
- A loose ball ploughs into snow instead of hopping on top: it may climb 1.2 px per px rolled (`touchLayer`).
- **Pushed-ball growth is fitted to films of the original** (350 px/s sweep over 84 % of the box): 16 px of snow ends at 23.4 px radius, 29 px at 27.8. Mass per px pushed = 2.1 + 0.17 × depth ahead, none on a bare box, fading out from mass 4000 to 5000 so pushing never reaches the 5300 burst.
- **Faking the date does not control the native snow:** with `Date` set to July 2027 after load and `/new` remounted, it stayed on (a check made once at load is not excluded). The date table in its code picks greetings.
- To compare with the original, copy its canvases into a filmstrip while dispatching synthetic `pointermove`s on `main`.
- `settle()` smooths the deviation from the goal profile, not raw height, or it cuts steps into the drift's rounded ends.
- Icons go through `DOMParser`, not `innerHTML`.
- Growth uses the full frame gap, so a hidden tab catches up on return.
- Debug from the console: `claudeSnowDay.skip(900)` adds 15 minutes of snow; `claudeSnowDay.state`.
- Not copied: the native "Snow day, <name>?" greeting and the spark shake.
