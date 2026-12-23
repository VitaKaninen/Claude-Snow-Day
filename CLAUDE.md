# Claude Snow Day

Tampermonkey script for `claude.ai/new`: keeps the December 2026 snow effect after Anthropic retires it.
Shared rules: `../CLAUDE.md`. Clean-room rewrite: never paste Anthropic's bundle code in here.

- **Stands aside for the native snow.** `button[aria-label="Turn snow off"]` present = native snow is running → script idles and hides its button. Label "Turn snow on" or no button → script runs. The labels are English only.
- **Defaults are measured from the original; settings change them.** `DEFAULTS`/`FIELDS` (localStorage `claude-snow-day.settings`, window opened by right-clicking our snowflake button) hold everything the user can set; `CFG` holds the rest. Never retune a default by taste: film the original first.
- **Measured values:** 10 px coat (tau 38 s), drift (tau 360 s) with humps at 42 % and 79 % of the box, peak ~90 px, same shape every time; ground from 600 s (tau 1080 s), up to ~23 % of page height; blizzard from 5 to 60 idle minutes, ~36x the calm flake count (calm ~106 on a 1359x857 page); flakes 3-5 px, soft squashed blobs.
- **Flakes land on the message box**, which leaves a sheltered patch downwind of it, as in the original.
- **Snow colours:** lit #e9e9e8 to shaded ~#dedede with per-pixel speckle, no grey rims in dark mode. `shading()` starts a shadow at each crest, darkest at the fold and fading with distance; `FOLDS` holds how each fold bulges forward and then slants back, measured from the original; it is cached per layer and redrawn when the snow changes.
- **CPU (user complained, 2026-12-23):** keep these or it comes back: `goals()` caches hill shapes (bump `shapesTurn` when something they depend on changes); `shading()` repaints only changed columns, at most every 250 ms unless the layer is `hot`; pointer gusts go through a coarse grid (`blow`); flakes come from one sprite sheet. Measured at 1359x857: calm ~6 % of a core, full blizzard ~26 % idle, ~65 % with the pointer moving. Time it by wrapping `requestAnimationFrame`.
- Resting balls are drawn before the drift, so the pile overlaps their foot.
- Crumb landings are capped at 40 mass and spread 26 px, or a deep dig lands as a spike (user complained about spikes before).
- The panel stops key events, or claude.ai moves stray typing into its message box.
- `main` on claude.ai is a containing block for `position: fixed` (canvas landed at x=298, main at 288), so `measure()` corrects each canvas by its measured offset. Don't replace with plain left/top.
- **Never make the canvas the first child of `main`:** claude.ai sets `padding-top` (138 px) on the first child to centre the message box; taking that slot shifts both the snow and the box.
- The page can hold two `main`s; use `card.closest('main')`.
- Ground snow is capped under controls near the bottom edge (`findRoom`/`roomAt`), or it buries the white "Recents" link. That link is outside the card's `main`: search the whole document. Not re-measured while the page is scrolled.
- **Sweeping never moves snow ahead of the pointer** (user, 2026-12-23; pushing it, even capped, made waves). As in the original: the pointer digs a trench (`dig`/`cave`), and 44 px of steady sweep (<= 600 px/s) through the message box's snow rolls up a ball that is pushed along and grows (`gather`, `pushed`). Bottom snow is only dug, no ball.
- A loose ball ploughs into snow instead of hopping on top: it may climb 1.2 px per px rolled (`touchLayer`).
- **Pushed-ball growth is fitted to films of the original** (350 px/s sweep over 84 % of the box): 16 px of snow ends at 23.4 px radius, 29 px at 27.8. Mass per px pushed = 2.1 + 0.17 × depth ahead, none on a bare box, fading out from mass 4000 to 5000 so pushing never reaches the 5300 burst.
- **Faking the date does not control the native snow:** with `Date` set to July 2027 after load and `/new` remounted, it stayed on (a check made once at load is not excluded). The date table in its code picks greetings.
- **To compare with the original:** in the page, wrap `performance.now` and `requestAnimationFrame` with an added offset to fast-forward (both versions catch up in one frame), dispatch synthetic pointer + mouse moves on `main`, and copy the canvases (scaled up) into a filmstrip canvas, then screenshot. Reload per version. After a jump of ~2700 s the original stalls for a few seconds and its blizzard ignores pointer moves: rig artefacts. Setting `data-mode` by hand switches our palette but not the original's.
- **Light mode, measured 2026-12-23:** body white, full shadow 230/239/251, mean in shadow ~240, faint rim (`rim`: 247 at the edge to 254 at 15 px, or white snow vanishes on the white page), loose lumps #ddeaf9, balls almost white, flakes 170/197/230 opaque, same count and size as ours.
- **The user runs Dark Reader in Chrome:** claude.ai looks dark even in its light theme. For a true light page add `<meta name="darkreader-lock">` to the test tab's head; canvas pixels are not affected either way.
- `goals()` caches at the first frame: to test other `prefs` in memory, load with Claude's own snow on, change `claudeSnowDay.prefs`, then turn Claude's snow off.
- `settle()` smooths the deviation from the goal profile, not raw height, or it cuts steps into the drift's rounded ends.
- Icons go through `DOMParser`, not `innerHTML`.
- **The idle blizzard is easy to miss** (user, 2026-12-23: "nothing happens"): any input resets it and strength grows as s^3.2, as in the original. The settings window's "Start a blizzard now" (`called`/`calledUp`, 12 s up, 6 s down) ignores input and is not saved; "Add 10 minutes of snow" is `growSnow(600)`.
- **Claude's own Settings pages are blocked for browser tools** (the tab errors): the user must switch the theme. Don't set it another way.
- Growth uses the full frame gap, so a hidden tab catches up on return.
- Debug from the console: `claudeSnowDay.skip(900)` adds 15 minutes of snow; `claudeSnowDay.state`.
- **Greeting:** `greet()` edits the greeting's text node (`[data-new-page-greeting-text]`, else large text beside an icon above the box) and `ungreet()` puts the page's own back. Never replace the node: React keeps a reference to it. Name comes from the account button's avatar label, else the greeting's last comma part, else "Snow day?".
- **Spark:** measured from the original: each click on it turns the svg's wrapper 0, -18, 15, -11, 6, 0 degrees over 600 ms, ease-in-out; no hover or idle movement, and clicks have no effect on the snow. Claude's page does not do it while its snow is off.
- claude.ai cannot be scripted in the built-in browser pane; test in Chrome. In Chrome, script output holding class names or a version string gets blocked by the tool's filter: return sizes and tag names.
