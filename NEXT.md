# Next

**Asked for (user, 2026-12-23):**
1. The winter snow on claude.ai/new available all year, even if Anthropic switches it off or stops sending its code; as close to the original as possible, without copying its code.
2. A settings window: min/max snowfall, wind and similar, and how often they change.
3. Less CPU use (reported a spike after v0.9.1).

Sweeping must roll up a snowball, never push waves or leave spikes.

**State:** v0.10.2 committed, nothing in progress. All three done:
- Drift, ground, shading, flakes, blizzard, snowball, crumbs and snowman were filmed beside the original and matched.
- Settings window (right-click our snowflake button) tested live: typing, changing weather, surviving a reload, reset.
- Script time on the user's settings, share of one core: calm 56 % -> 6 %, blizzard idle 54 % -> 26 %, blizzard with the pointer moving 88 % -> 65 % (at 56 fps, was 19).

**Asked the user, not answered:** whether to add the "Snow day, <name>?" greeting and the shaking spark logo. Do not start unasked.

**Waiting to hear:** whether v0.10.2 fixed the CPU spike in Task Manager (not rechecked there), and how the snow feels. If a blizzard is still too heavy: draw the flakes with WebGL points (drawing them is about half of a blizzard frame).

**Decision:** no saved copy of Anthropic's code (user asked, Claude declined); our script needs none of it.

**Not checked:** light mode against the original; small thrown balls breaking on hard landings (`BREAK_SPEED` 560) were not filmed again after the change.

**Known differences from the original:** the greeting and spark above; our shading is slightly smoother and the fold lines straighter; the underside wave of the drift is more regular.

**Working facts**
- Chrome's Tampermonkey tracks the file on disk: save, wait ~10 s, reload; `claudeSnowDay.version` shows what is running.
- In Chrome, Claude's own snow is off and ours on. The user has their own settings saved there (localStorage; e.g. blizzard 0.5 to 5 idle min, bottom depth 200 %, flakes up to 8 px): never reset them while testing.
- No GitHub remote (user has not asked to publish); no `@updateURL` until there is one.
