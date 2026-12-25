# Next

**Asked for (user, 2026-12-23):**
1. The winter snow on claude.ai/new available all year, even if Anthropic switches it off or stops sending its code; as close to the original as possible, without copying its code.
2. A settings window: min/max snowfall, wind and similar, and how often they change.
3. Less CPU use (reported a spike after v0.9.1).

4. The "Snow day, <name>?" greeting and the shaking spark.

5. Compare light mode with the original, and fix what differs (done in v0.13.0; dark mode shares the new fold shapes).
6. A way to see the blizzard and other effects without waiting (done: two buttons at the top of the settings window).

7. Blizzard that really starts by itself, script stopping when the monitor is off, smaller empty strip at the top (v0.14.0: quicker build-up with own times, "Stop everything after" and "Empty strip at the top" settings, both defaulting to the old behaviour).

8. Wind blows the lying snow around, peaks first, off the page downwind (v0.16.0, "Blown around by wind" setting).

9. Bottom snow evens out after long wind; the user wants it to form drifts and piles, realistically (2026-12-25). Asked which algorithms exist; proposal below, waiting for a go-ahead.

Sweeping must roll up a snowball, never push waves or leave spikes.

**State:** v0.17.0 committed, nothing in progress. The user's Chrome theme was switched to light for the comparison; told them they can switch back.

Done:
- Drift, ground, shading, flakes, blizzard, snowball, crumbs and snowman were filmed beside the original and matched.
- Settings window (right-click our snowflake button) tested live: typing, changing weather, surviving a reload, reset.
- Script time on the user's settings, share of one core: calm 56 % -> 6 %, blizzard idle 54 % -> 26 %, blizzard with the pointer moving 88 % -> 65 % (at 56 fps, was 19).
- Greeting and spark tested live in Chrome: our snow on, off, on again, and Claude's snow on and off.

**CPU, reported high again 2026-12-23 (v0.12.0), share of one core of 16, all processes of the program:** Chrome with one snow tab: calm 10-27 %, full blizzard 84-102 % (script itself 5 % and 34 %, pointer still). At the same time LibreWolf, the user's own browser, jumped between 5 % and 299 %, cause unknown: asked the user whether claude.ai with this script is open there. If it is, measure and optimise for Gecko.

Sweeping: 37 % during, 34 % for ~3 s after (v0.12.0: 32 %, 32 %).

**Waiting to hear:** which browser/window shows our top strip larger than the original's (equal in Chrome, dark mode); the LibreWolf answer above, and how the snow feels. If a blizzard is still too heavy: draw the flakes with WebGL points (drawing them is about half of a blizzard frame).

**Proposal for item 9 (nothing built yet): Werner's 1995 slab model for the ground layer, replacing the pick/land rules in `scour()`.**
- Why it flattens now: `scour()` blurs the whole layer every frame, picks lumps by height cubed (crests first), lands them anywhere as 68 px mounds, and loses what leaves the page.
- Rules: pick a random column, not only crests; none from the wind shadow (15 degrees below a crest, downwind). Hop 5 cells downwind; always stop in shadow, else stop with chance 0.6 on snow, 0.4 on bare ground, or hop again. Slide where steeper than the angle of repose. Snow leaving one side comes in at the windward side.
- Throwaway test (340 cells of 4 px, 41 px mean depth, 20 min, 2 seeds): from flat snow, 3 drifts of 103-118 px within 5 min, also with wind reversing every 110 s; no snow lost. Drifts keep merging (1-3 left, up to 196 px), so a height limit is needed. Rates there were not matched to the real script.
- Rescal-snow (snow version, with hardening) is C, GPL-3.0 and takes minutes to hours per run: ideas only. The hop, stop and slope numbers are from memory (the 1995 paper would not load); the 15 degree shadow and hop 5 are confirmed by a University of Chicago lab sheet.

**Decision:** no saved copy of Anthropic's code (user asked, Claude declined); our script needs none of it.

**Not checked:** what the browser does when the monitor really turns off (only the idle stop was tested); small thrown balls breaking on hard landings (`BREAK_SPEED` 560) were not filmed again after the change.

**Known differences from the original:** on page load the usual greeting can show for up to 0.5 s before ours; bottom snow folds follow the original at 100 % depth but look different when the depth setting is raised; the underside wave of the drift is more regular.

**Working facts**
- Chrome's Tampermonkey reads the file from disk again (user, 2026-12-25). `claudeSnowDay.version` shows what is running.
- In Chrome, Claude's own snow is off and ours on (left that way 2026-12-23; it was the other way round before testing). The user has their own settings saved there (localStorage; e.g. blizzard 0.5 to 5 idle min, bottom depth 200 %, flakes up to 8 px): never reset them while testing.
- Public repo `VitaKaninen/Claude-Snow-Day` (user, 2026-12-23), the update channel: `@updateURL` points at raw `main`, so commit and push every version bump.
