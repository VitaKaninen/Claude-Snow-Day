# Next

**Asked for (user, 2026-12-23):** the winter snow on claude.ai/new available all year, even if Anthropic switches it off or stops sending its code; as close to the original as possible without copying its code; plus a settings window (min/max snowfall, wind, how often they change). Sweeping must roll up a snowball, never push waves or leave spikes.

**State:** v0.10.2 committed, nothing in progress. CPU use cut after the user reported a spike; if it is still too high in a blizzard, next step is drawing flakes with WebGL points (drawing them is about half of a blizzard frame). Drift, ground, shading, flakes, blizzard, snowball, crumbs, snowman and throwing were each filmed beside the original and matched. Settings tested live: typing, weather changing, surviving a reload, reset.

**Decision:** no saved copy of Anthropic's code (user asked, Claude declined); our script needs none of it.

**Not checked:** light mode against the original; how it feels to the user.

**Known differences from the original:** the "Snow day, <name>?" greeting and the spark shake (offered to the user, not answered); our shading is slightly smoother and the fold lines straighter; the underside wave of the drift is more regular.

**Working facts**
- Chrome's Tampermonkey tracks the file on disk: save, wait ~10 s, reload; `claudeSnowDay.version` shows what is running.
- In Chrome, Claude's own snow is off and ours on. The user has their own settings saved there (localStorage; e.g. blizzard 0.5 to 5 idle min, bottom depth 200 %, flakes up to 8 px): never reset them while testing.
- No GitHub remote (user has not asked to publish); no `@updateURL` until there is one.
