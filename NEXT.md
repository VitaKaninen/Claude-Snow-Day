# Next

**Asked for (user, 2026-12-23):**
1. The winter snow on claude.ai/new available all year, even if Anthropic switches it off or stops sending its code; as close to the original as possible, without copying its code.
2. A settings window: min/max snowfall, wind and similar, and how often they change.
3. Less CPU use (reported a spike after v0.9.1).

4. The "Snow day, <name>?" greeting and the shaking spark.

5. Compare light mode with the original, and fix what differs.
6. A way to see the blizzard and other effects without waiting (done: two buttons at the top of the settings window).

Sweeping must roll up a snowball, never push waves or leave spikes.

**State:** v0.12.0 committed. **In progress: light mode comparison**, waiting for the user to switch claude.ai to the light theme in Chrome (browser tools cannot open its Settings). Next step once light: film Claude's own snow (toggle top right, turn it off again after) and ours side by side at the same moments, compare flake colour/size/speed/count, snow body, shading, twig and grain with the `LIGHT` constants, fix, then tell the user to switch the theme back.

Done:
- Drift, ground, shading, flakes, blizzard, snowball, crumbs and snowman were filmed beside the original and matched.
- Settings window (right-click our snowflake button) tested live: typing, changing weather, surviving a reload, reset.
- Script time on the user's settings, share of one core: calm 56 % -> 6 %, blizzard idle 54 % -> 26 %, blizzard with the pointer moving 88 % -> 65 % (at 56 fps, was 19).
- Greeting and spark tested live in Chrome: our snow on, off, on again, and Claude's snow on and off.

**CPU, reported high again 2026-12-23 (v0.12.0), share of one core of 16, all processes of the program:** Chrome with one snow tab: calm 10-27 %, full blizzard 84-102 % (script itself 5 % and 34 %, pointer still). At the same time LibreWolf, the user's own browser, jumped between 5 % and 299 %, cause unknown: asked the user whether claude.ai with this script is open there. If it is, measure and optimise for Gecko.

**Waiting to hear:** the LibreWolf answer above, and how the snow feels. If a blizzard is still too heavy: draw the flakes with WebGL points (drawing them is about half of a blizzard frame).

**Decision:** no saved copy of Anthropic's code (user asked, Claude declined); our script needs none of it.

**Not checked:** small thrown balls breaking on hard landings (`BREAK_SPEED` 560) were not filmed again after the change.

**Known differences from the original:** on page load the usual greeting can show for up to 0.5 s before ours; our shading is slightly smoother and the fold lines straighter; the underside wave of the drift is more regular.

**Working facts**
- Chrome's Tampermonkey tracks the file on disk: save, wait ~10 s, reload; `claudeSnowDay.version` shows what is running.
- In Chrome, Claude's own snow is off and ours on. The user has their own settings saved there (localStorage; e.g. blizzard 0.5 to 5 idle min, bottom depth 200 %, flakes up to 8 px): never reset them while testing.
- No GitHub remote (user has not asked to publish); no `@updateURL` until there is one.
