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

9. Bottom snow must form drifts and piles in wind instead of evening out; good looks matter, realism does not, and the amount of snow may be changed for it (v0.18.0, slab model).

On the message box, sweeping must roll up a snowball, never push waves or leave spikes.

10. Bottom snow that acts like real snow (v0.21.0 to v0.25.0, all on 2026-12-25). Rules and reasons: `docs/SNOW.md`.

11. Wind on the bottom snow (v0.26.0, 2026-12-27). User: snow must come off the leading edges and tops, highest fastest, become airborne, settle behind each hill, fly farther in harder wind; lying snow is anchored and never slides. Done, tested only on the local page. v0.27.0: flat flight paths, hugging only the leading edge, long carry past the peak. v0.28.0: big flakes settle first, shorter flights, no wrapping at the page edges. v0.29.0: blown snow moves and falls exactly like the background flakes, dry snow slides up leading edges only and sticks elsewhere. v0.30.0: no more climbing; a wind-sized bump, normal fall, skitter on landing (user: 'getting really close'). Not changed: wind on the message box's snow (`scour`), which still smooths its surface. Waiting to hear how it looks. v0.31.0: skidding is wind push against weight, so sizes sort themselves; gusts along the surface. v0.32.0: real airflow model instead of painted gusts, no bump at pick-up, grains hop and fly off crests; v0.33.0: slow grains always stick, big ones first; top flakes drawn in front of claude.ai's bar. v0.34.0: grains carry only the snow they show (user: hills grew larger than the grains that made them), and the mouse stirs swirls in the air. v0.35.0: the mouse raises flurries close to the bottom snow (own setting), small flakes fall past the message box (setting). Tune: `CFG.stir` (mouse swirls), rate in `flurry`, `CFG.grains` (how many fly), `CFG.swirl` (gusts), `CFG.hop` (bounce), `CFG.wear`, `CFG.airDrag`/`airShelter`, `HEFT`, `RUB`, `LAG`, hill spacing (115 px in `cap`).

12. More variety in long blizzards (v0.37.0, 2026-12-27). User: "after a while, everything tends to smooth out and become flat"; suggested trees that load up and drop their snow or make a big pile on one side. The user ran 200 % bottom depth only to get hills and will go back to 100 %: tune for 100 %. Done: growing hills no longer wear (the cause of the flatness), drifting shape on the message box, slabs off its ends, small pines. v0.38.0, from the user's sketch: big bare trees at both edges with limbs over the page, tips dropping little and often, near the trunk seldom and much, leaning under the load and springing back; pines now off by default. Seen running on claude.ai in Chrome. Rules: `docs/WIND.md`, `docs/SNOW.md`; long test: `docs/TESTING.md`. The user's Chrome still has the bottom depth at 200 %: theirs to change. Waiting to hear how it looks: size, how far they lean, how often they drop, piles on the message box. Ideas told to the user, not built: overhanging crests that break off, animal tracks across the snow, sliding layers on steep hills. Not tested: LibreWolf.

## Handoff, 2026-12-28 (v0.56.0, pushed): start here

**User:** the Snow slider also speeds the flakes up (fine), but after lowering it the speed takes long to return, and a small nudge back to normal speeds everything up for a few seconds. **Done:** `docs/TESTING.md`, test bar. Measured on the local page: 10x back to normal in ~2.5 s (was ~15 s), 0.5x without any burst.
**Not tested:** claude.ai itself, LibreWolf.
**Last question to the user:** none open. **Next step:** the user's verdict on this, on the test bar, and on v0.54.0 (bulldozer, balls).

## Handoff, 2026-12-28 (v0.55.0, pushed)

**This session, in order:** explained how sweeping made snowballs and what "Add 10 minutes" did; tested v0.53.0 at the user's request (lumps appeared out of nothing behind the ball); v0.54.0 bulldozer, rolling ball, balls that let themselves be picked up; v0.55.0 test bar.
**Last question to the user:** "Should I build it like this?" (test bar); answered yes, built. None open.
**Told the user, no answer yet:** a pushed ball climbs to ~60 degrees, not 45; the bulldozer stops ~140 px before a ball at the pointer's height; heaps get up to ~270 px high at the bottom; Snow at 10 costs ~5.4 ms a frame instead of 1.3.
**`.claude-temp/old.js`** = v0.55.0, for `/new?step&old`; can be deleted.

**User:** "I need a better way to test things"; agreed to the plan. **Done:** test bar with Snow, Time, Hold, Clear snow -> `docs/TESTING.md`. "Add 10 minutes of snow" is gone.
**Not tested:** claude.ai itself (does the bar sit well under its header?), LibreWolf, light mode.
**Nothing in progress. Next step:** the user plays with v0.54.0 (bulldozer, balls) using the bar; wait for the verdict on both.

## Handoff, 2026-12-28 (v0.54.0, pushed)

**User's design:** low in the snow = bulldozer (clear behind, heap ahead that grows, slides and falls off the end), across the top = a ball that rides the surface and takes r/5 of it; also at the bottom of the page; balls must not run away when the hand wants to pick them up.
**Done:** all of it. Rules and reasons: `docs/SNOW.md` (`push`). Test: `test/push.js`. Pointer move with a full-width heap at the bottom: ~0.6 ms.
**Not tested:** claude.ai itself, LibreWolf, light mode, a real hand (only scripted strokes).
**Tune:** 2/3 and 14 in `startPush`; `REAR`, `FACE`, `rough` in `doze`; `contact`; r/5 and slope 0.35 in `touchLayer`.

## Handoff, 2026-12-28 (v0.53.0, pushed)

**User:** pressing on the message box's snow destroyed it (from the original); "make it all the same, like it is at the bottom, unless you think it serves a purpose". **Done:** same code for both (`plow(layer, ..)`, `docs/SNOW.md`); kept only the snowball that a slow sweep rolls up there. Also fixed: NaN from a square root in `Layer.plow`, which could hit the bottom snow too. Tested on the local page only.

**This session, in order (details in the sections below):** v0.50.0 grab and shake branches; v0.51.0 snowfall before accumulation, blizzard as one gradual ramp; v0.52.0 stacked branches share the flakes; v0.53.0 box snow like bottom snow. In between the user asked how long the melt takes: ~7 min from the blizzard easing off to the next round (one simulated cycle), light snow all the while.

**Seen by the user on claude.ai:** v0.51.0 (the branch screenshot). No word yet on v0.50.0, v0.52.0, v0.53.0. LibreWolf and light mode untested for all four.

**Last question to the user:** none open. Offered: snowballs that pick up more snow, as the same slow sweep now gives ~21 px radius instead of 32 (the ball no longer gains from destroyed snow; growth in `touchLayer`, account in `drift.spare`).

**Nothing in progress. Next step:** the user's verdict on v0.50.0 to v0.53.0.

## Handoff, 2026-12-28 (v0.52.0, pushed)

**User (screenshot of v0.51.0 on claude.ai):** the lower right branch got snow long after the others had dropped theirs several times, and from the trunk instead of the tip. **Done:** stacked limbs share the flakes (`docs/SNOW.md`, `CATCH`); simulated only (`test/limbs.js`, 3 runs each). Side effect: more snow reaches the ground, the blizzard starts ~1 min earlier (~17 min).

**Nothing in progress. Next step:** the user's verdict on v0.50.0 to v0.52.0.

## Handoff, 2026-12-28 (v0.51.0, pushed)

**The user's words:** asked for a breakdown of every part over time in px/s (melting per surface, its shape, snowfall in the same unit). "Accumulation begins before the snow has begun to fall very hard at all, and I think this should be reversed": melting stays fast, the snow picks up and drives the melting down; accumulation from about normal snowfall on; the rate stays there a while; the blizzard starts at 20-30 px on the ground. Then: the blizzard costs much CPU, so use larger flakes, faster wind that changes more often, more swirls; "there is no actual blizzard event, it all just picks up speed over time until it is basically a blizzard".

**Done:** all of it; rules in `docs/SNOW.md`. Setting `stormAt` replaced by `stormDepth`, `sizeStorm` by `sizeMost`. Blizzard frame on the local page, same wind, two runs: 7.9 -> 5.3 and 8.2 -> 6.4 ms. Hills last as before in 2 x 2 h.

**Not tested:** claude.ai itself, LibreWolf, light mode.

**Tune:** `COLD`, `SHARE`, 5.8 in `heat`; steps in `seasonOf`; 240 s in `stepCycle`; `CFG.stormFlakes`; tau in `stepAir`; 1.7 in `stepFlow` (swirls high up).

**CPU, what is left:** blown grains ~2 ms, flakes ~2.5, trees ~0.5.

**Known, older than v0.50.0:** with "Depth at the bottom" 0 % the ground heights become NaN in a blizzard; no visible harm seen, cause not looked for.

**Nothing in progress. Next step:** the user's verdict on v0.51.0 and v0.50.0.

## Handoff, 2026-12-28 (v0.50.0, pushed)

**The user's words:** "I would like to be able to grab a tree branch and shake it to knock off some of the snow"; the mouse near it makes it wiggle, but moving fast across it should do more, "almost the same as if I were shaking it".

**Done:** both, for the big bare trees; rules in `docs/SNOW.md`. The small pines (off by default) are unchanged: fast swipes only, no grabbing.

**Not tested:** claude.ai itself, LibreWolf, light mode.

**Tune:** `kick` and 5500 in `brushOaks`; 1.7, 400, 3200 and 14 in `rattle`; `give` in `pull`.

**Nothing in progress. Next step:** the user's verdict on v0.50.0 (and still on v0.49.0).

## Handoff, 2026-12-28 (v0.49.0, pushed)

**The user's words:** landed snow was larger than the flake that made it and took ~5 s to melt, wanted 0.5; branches must get their snow from flakes too, not a general build-up; "the more snow above it, the faster it melts from below"; the box has more mass and melts faster, "maybe 5-10px/sec", so branches cool first: outer parts, middle, inner, then the message box, finally the ground, while the outer parts drop clumps that land and melt. Flake size grows with the snowfall: 3 px for the largest at the start, 8 in the blizzard.

**Done:** all of it; rules in `docs/SNOW.md`. Old settings `sizeMin`/`sizeMax` replaced by `sizeStart`/`sizeStorm`.

**Not tested:** claude.ai itself, LibreWolf, light mode with the new sizes, CPU while the user works during a blizzard.

**Tune:** `SHARE`, 10 and 5.8 in `heat`, 0.15 and 2 in `melt`, `STAY`.

**Nothing in progress. Next step:** the user's verdict on v0.49.0.

## Handoff, 2026-12-28 (v0.48.0, pushed)

**The user's words:** the blizzard must be "a natural part of the page progression and have nothing to do with idleness"; an extra icon beside the snowflake turns the blizzard off and resets the progression, the snow then melts as usual, which "will take a while"; build up over 15-20 min, blizzard 5-10 min, slow down, melt, cycle again. Early on: while no flake reaches the bottom nothing may appear there; then only big flakes stick for ~0.5 s, then medium, then small, each lasting longer.

**Done:** all of it; rules in `docs/SNOW.md` (the cycle, start of winter). Old settings `stormAfter`/`stormFull` are gone, new ones `stormAt`, `stormMin`, `stormMax`.

**Tested on the local page and with `test/cycle.js`:** whole cycles, sun button, settings window. **Not tested:** claude.ai itself, LibreWolf, CPU while the user works during a blizzard (it no longer stops on input).

**Nothing in progress. Next step:** the user's verdict on v0.48.0.

## Handoff, 2026-12-28 (v0.47.0, pushed)

**The user's words:** "make the snow from the air actually be the snow that accumulates on the ground ... the only accumulation come from the actual flakes themselves"; "Yes, build it that way and let the side banks go". Then: snow on branches melts faster toward the trunk and slower at the tips until later it is all the same, because the wood starts warm and the thick part needs more snow to cool.

**Done:** all of it. Rules and reasons: top of `docs/SNOW.md`.

**Tested on the local page:** slow start (dark; light mode shortly), 30 min blizzards from full and from empty, clearing gust, skip button, `ballTest(600)`, no console errors. Milliseconds per frame with drawing, v0.46.0 -> v0.47.0: early 0.28 -> 0.38, calm 2.29 -> 2.19, blizzard with 2000 flakes 5.52 -> 5.67.

**Not tested:** claude.ai itself, LibreWolf, small pines during the thaw, `sweepTest`, blizzards longer than 30 min with real flakes.

**Tune:** `CFG.pour` (speed of build-up), 55 px/s and 280 px in `gathering`/`stepFlakes` (early heaps), 0.4 in `warmth` (how much snow cools a limb), `chill` factor 1.5.

**Nothing in progress. Next step:** the user's verdict on v0.47.0 on claude.ai.

## Handoff, 2026-12-28 (v0.46.0, commit ba5eb35, pushed)

**User:** the start should build up slowly, driven by the snowfall, melting at first, box and branches together, ground last, then the blizzard as before; snow must act like chunks of dirt, not waves (sent three pictures of smooth peaks beside a big ball); dropped balls and falling clods stay as ragged lumps, falling snow smooths the gaps, small blown grains collapse, big ones leave bumps.
**Done:** all of it; rules in `docs/SNOW.md` (first two points) and `docs/WIND.md`. Local page only. 2 h blizzards: hills last, no added CPU time in the script (drawing not timed).
**Not tested:** claude.ai itself, LibreWolf, light mode, the small pines during the thaw.
**Waiting to hear** how it looks. Tune: steps in `seasonAt`, heaps in `thaw`, `CFG.pour`, lump width in `lay`, speed of smoothing in `sift`.
**Told the user, no answer yet:** the rounded humps on the message box are its own drift shape (`driftGoal`, `boxGoal`) and were left alone; offered to roughen them if they also look like waves.
**Older question, still unanswered:** which default settings to change, and to what (details in the v0.41.0 handoff below).
**Nothing in progress. Next step:** the user's verdict on v0.46.0 on claude.ai.
**Added unasked:** a light breeze on the early flakes (`breeze` in `stepFlakes`).
**Left behind:** `.claude-temp/old.js` = v0.45.0, for `/new?step&old`; can be deleted.

## Handoff, 2026-12-28 (v0.41.0, commit db5f306, pushed)

**The user's words:**
- The black bar at the top may stay; bright sparkles along its lower edge; bouncing bright balls on the message box in wind (v0.39.0, below).
- "See if there are ways to optimize the script. It seems like it is using a lot of CPU."
- Will change the trees later: wait with their cost until then.
- Then sent Task Manager readings of both browsers after each version.

**Done:** v0.40.0 and v0.41.0, all in `docs/SPEED.md`. Task Manager in a blizzard, before v0.41.0 -> after: LibreWolf main process 10.4 % -> 1.1 %, LibreWolf page process 6-8 % -> 9.5 %, Chrome in all 7.4-9.6 % -> 5.3 %.

**Done, v0.42.0:** live speed readout on the page (checkbox at the bottom of the settings window; how to read it: `docs/SPEED.md`). Tried on the local page in Chromium only.

**User, 2026-12-28:** LibreWolf runs at maybe 10-15 fps, Chrome at 30 or more (seen by eye).

**Done, v0.43.0:** LibreWolf drew 4x the needed pixels because it claims a 2x screen (`sharpness()`, numbers in `docs/SPEED.md`). User, same day: "That seems to have fixed it" (29.6 fps in LibreWolf, script 16 ms per frame).

**Done, v0.44.0, the clearing gust** (user, 2026-12-28: strong wind should now and then blow most snow off page, box and trees, "sort of like a reset", not all of it; approved with a 20-minute minimum; must taper up and down). Rules: `docs/WIND.md`. Watched once from start to end on the local page, started by hand: bottom 1.0 -> 0.33 of full in 87-110 s, box 72 -> 22 px, limbs nearly bare.

**Simulated (`test/squall.js`, v0.44.0):** starts by itself 11 times in 4 h at both 100 % and 500 % build-up (every ~20-25 min), always ends at 0.33-0.34 of full after 72-137 s; mean 37 px left; 500 % with 5 pines goes from ~145-170 px. Input ends it in ~8 s. "Blown around by wind" 0 plus the button works.

**Done, v0.45.0:** after a gust the bottom jumped 37 -> 61 px in a minute, because `clearControls` melted drifting snow around "Recents" into `owed`, which returns to the page. Not during a gust any more: 36 -> 40 px. Repeated 4 h runs: 11 gusts each, all ending at 0.33-0.34 after 74-142 s.

**Not tested:** light mode, claude.ai itself, LibreWolf's speed during a gust.

**User, 2026-12-28:** temporary files go in `.claude-temp/` in the project, never `/tmp` (now in the global `CLAUDE.md`). Running `node test/squall.js` is approved.

**Asked last:** which defaults the user wants to change, and to what (they want to change some; got a description of the first hour on defaults). Not answered yet. Know before doing it: `stormCurve` picks the slow original curve when the times equal `DEFAULTS`, so new default times need that changed too; saved settings hold every key, so new defaults do not reach a browser where any setting was ever changed. Also waiting to hear how the gust looks.

**Next step:** none open on speed. The trees are now the slowest row in LibreWolf (3.6 ms): take that up with the user's own tree changes.

Not asked for, only mentioned: `WmiPrvSE.exe` keeps half a thread busy on this machine.

**Not tested:** v0.39.0 to v0.41.0 in light mode; window scaling above 100 %.

## v0.39.0, 2026-12-28

**User:** the black bar at the top may stay, undo the attempts to remove it; flakes flashed bright in a line at its lower edge; on the message box in wind, bright little balls kept bouncing up and merging.
**Done:** front canvas for the top and the "Empty strip at the top" setting removed; box grains are now few, small, faint, and blow off the end instead of dropping back (reasons: `CLAUDE.md`). Seen on the local page only, not on claude.ai or in LibreWolf. Tune: rate 0.05 in `scour`, height `skim: rand(5, 18)`.
**Waiting to hear** how both look. Older notes below about `cap`/strip are obsolete.

## Handoff, 2026-12-27 (v0.38.0, commit 917cf4f, pushed)

**The user's words:**
- Run a long blizzard test, hours if needed; find ways to more variety, since all smooths out flat; maybe trees that build up snow and drop it all, or pile it on one side; any other ideas?
- Will go back to 100 % bottom depth if hills come another way.
- Sketch: a large trunk with one or several branches hanging on one side; snow falls in different places, off the end more often but less, near the trunk less often but more.
- Maybe a smaller one on the other side; no leaves, solid brown trunk and branches; leans over when full, springs back when the snow falls. The snow is foreground, the pines are far background.

**Done:** all of it (item 12 above). Six simulated 4 h blizzards at 100 % depth: hills last, mean depth steady ~93-103 px; old version flat within 20-30 min.

**Last question to the user:** none open. **Nothing in progress.**

**Not tested:** LibreWolf; falls and blizzard on claude.ai itself (seen there only in calm weather); mouse knocking snow off the big limbs (`brushOaks`; only the pines' `brush` was tried); the big trees in narrow windows; `sweepTest()` since the big trees (fine on v0.37.0).

**Tune:** `holds`, `grip`, rate in `loadOak`; lean 52 and flex 44 in `stepOaks`; `PATTERN`, `spare` in `pile`; `boxGoal`.

## Handoff, 2026-12-27 (v0.36.0, pushed)

**The user's words, by round (all about wind on the bottom snow):**
- Snow leaves the leading edges and tops, highest fastest, flies, settles behind each hill, farther in harder wind; lying snow is anchored, never slides (v0.26.0).
- Flatter paths; hug only the leading edge (v0.27.0).
- Large flakes settle first; not across the whole page; no wrapping at the edges (v0.28.0).
- No floating when the wind stops; same wind and falling speed as the background flakes; background snow is wet and sticks, blown snow is dry (v0.29.0).
- "Getting really close": rise proportional to the wind; a small bump, normal gravity, then it skitters and settles (v0.30.0). This replaced the slide up the leading edge.
- Skid length follows the wind; heavy grains stop where they must go up and build a new bank, middle ones climb shallow slopes, light ones blow over; snow sticks only once it has stopped for a moment; the wind at the snow should gust so sizes drop in different places (v0.31.0).
- No bump at pick-up; strong gusts dislodge snow, in isolated spots, sometimes against the wind; the wind itself throws it up (easy to overdo, so a real model); least wind in valleys, most on peaks; snow bounces up the leading edge, is tossed over the peak on the same line, rolls a bit and stops (v0.32.0).
- Big grains stick sooner as the wind slows, the smallest blow around longest; none may stand trembling; the bar at the top still hid the snow in LibreWolf (v0.33.0).
- "Overall, it is a lot better." A hill can never be larger than the pieces that made it, always less; moving the mouse in the air should make swirls and gusts like those at the bottom (v0.34.0).
- A setting for the cursor's effect, meant for controlling the flurries at the surface, stronger close to the ground; about half the snow should pass the message box, maybe the small flakes (v0.35.0).
- "Everything else looks pretty good." The snowman waves when the mouse is near and shakes hands with it; wind-blown clumps weigh halfway between flakes and thrown snow; no size limit on snowballs and snowmen (v0.36.0).

**Done:** all of it. Rules and reasons: `docs/WIND.md`. Tests: `test/wind.js` (`windTest`, `pathTest`, `lullTest`, `riseTest`, `sortTest`, `rough`).

**Last question to the user:** no decision open. Asked them to check in LibreWolf: strip setting 0 there too (saved per browser), snow visible at the very top; if not, which version the settings window shows (should be v0.33.0). Not answered yet.

**Nothing in progress. Waiting to hear** how v0.36.0 looks: snowman, weight of the clumps (`CFG.clumpFall`), big snowballs, flurries from the mouse (default 200 % near the snow is a guess), flakes under the message box, hill growth, whether 3-4x more blown grains is too dense, whether the hills now change too slowly, strength of the mouse swirls.

**If the top is still empty in LibreWolf:** first make sure v0.33.0 is running there. The cause was never found: making the bar see-through (v0.32.0) worked in Chrome only. `cap` was proven in Chrome by colouring the wide `header` red.

**Not tested:** LibreWolf/Gecko at all; wind on claude.ai itself (only that the script runs there, and the top strip); light mode; hills at 200 % depth in gusty storms with v0.33.0 (last good run was just before v0.32.0: hills between ~145 and ~270-315 px). `sweepTest()` was fine on v0.32.0.

**Known in v0.33.0:** a full blizzard frame costs ~7.0 ms (6.1 in v0.31.0, measured on v0.32.0); in steady 160 px/s wind ~10 % of grains cross most of the page (v0.32.0); steady 95 px/s wind: mean depth ~90, hills 55-143 px after 160 s.

## Handoff, 2026-12-25 (v0.25.0, commit f5e1b36, pushed)

**The user's words, by round:**
- Pressing from above dents the snow, coming from below flings it, none is destroyed unless pushed offscreen; it is not a liquid.
- No bounce; packs 10 %, remembered; new snow on top packs separately; tossed snow is loose again.
- Fast drags knock peaks over instead of raising waves; moving snow slides and scatters before it sticks.
- Slow movement packs or pushes level, only fast movement flings; sideways counts only at a shallow angle.
- From real snow: cut walls stand, even 20 ft, until broken; hands make chunks, not powder; no powder puff; flings take out much more, in larger chunks plus small pieces, which may break on landing; a slow push heaps snow in front, packed snow resists; only wind makes snow flow.

**Done:** all of it, in v0.25.0. **Rejected, do not rebuild:** pushing like a liquid with left-drag balls and right-drag digging (v0.19.0, commit 6624e93); packing down to 45 % (v0.21.0).

**Last question to the user:** none open. Asked "make it more realistic", Claude said a concrete "X does Y, real snow does Z" works far better; the user answered with the last round above.

**Nothing in progress. Waiting to hear** how v0.25.0 feels. Offered: chunks that break up finer if sweeps leave it too bumpy.

**Not tested:** claude.ai itself (only scripted moves on the local test page, `test/sweep.js`); the user's own 200 % bottom depth; light mode chunks; CPU use with chunks flying in real time.

**Known in v0.25.0:** fast sweeps leave crests of 14-30 px (6-13 px in v0.23.0/v0.24.0); part of a straight-up fling falls back into its hole; hard back-and-forth sweeping pushes ~4 % of the snow off the page.

**Where to tune:** `CFG.packing`; `throwSpeed` setting (900 px/s is a guess); chunk size and share in `plowGround`; breaking in `shatter`; sliding distance `drag` in `land`; pile height in `shovel`; slope of broken snow in `crumble`.

**Older:** the user's Chrome theme was switched to light for the comparison; told them they can switch back.

Done:
- Drift, ground, shading, flakes, blizzard, snowball, crumbs and snowman were filmed beside the original and matched.
- Settings window (right-click our snowflake button) tested live: typing, changing weather, surviving a reload, reset.
- Script time on the user's settings, share of one core: calm 56 % -> 6 %, blizzard idle 54 % -> 26 %, blizzard with the pointer moving 88 % -> 65 % (at 56 fps, was 19).
- Greeting and spark tested live in Chrome: our snow on, off, on again, and Claude's snow on and off.

**CPU, reported high again 2026-12-23 (v0.12.0), share of one core of 16, all processes of the program:** Chrome with one snow tab: calm 10-27 %, full blizzard 84-102 % (script itself 5 % and 34 %, pointer still). At the same time LibreWolf, the user's own browser, jumped between 5 % and 299 %, cause unknown: asked the user whether claude.ai with this script is open there. If it is, measure and optimise for Gecko.

Sweeping: 37 % during, 34 % for ~3 s after (v0.12.0: 32 %, 32 %).

**Waiting to hear:** which browser/window shows our top strip larger than the original's (equal in Chrome, dark mode); the LibreWolf answer above, and how the snow feels. If a blizzard is still too heavy: draw the flakes with WebGL points (drawing them is about half of a blizzard frame).

**Decision:** no saved copy of Anthropic's code (user asked, Claude declined); our script needs none of it.

**Not checked:** what the browser does when the monitor really turns off (only the idle stop was tested); small thrown balls breaking on hard landings (`BREAK_SPEED` 560) were not filmed again after the change.

**Known differences from the original:** on page load the usual greeting can show for up to 0.5 s before ours; bottom snow folds follow the original at 100 % depth but look different when the depth setting is raised; the underside wave of the drift is more regular.

**Working facts**
- Chrome's Tampermonkey reads the file from disk again (user, 2026-12-25). `claudeSnowDay.version` shows what is running.
- In Chrome, Claude's own snow is off and ours on (left that way 2026-12-23; it was the other way round before testing). The user has their own settings saved there (localStorage; e.g. blizzard 0.5 to 5 idle min, bottom depth 200 %, flakes up to 8 px): never reset them while testing.
- Public repo `VitaKaninen/Claude-Snow-Day` (user, 2026-12-23), the update channel: `@updateURL` points at raw `main`, so commit and push every version bump.
