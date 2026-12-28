# CPU use

Measured in Chrome on claude.ai, 1647x942, the user's settings (bottom depth 200 %, 4 pines), 2026-12-28.

- **Globals are slow under Tampermonkey: keep the `const { Math, performance, ... } = window, undefined = void 0` line at the top.** Without it `feel()` ran 7x slower on claude.ai than on the local page (105 against 15 ms per 300,000 calls), while plain `Math` in the page itself was as fast as anywhere. Blizzard frame ~60 -> 5.5 ms, calm 2.0 -> 0.8 ms. Any other global used in a per-frame or per-column loop goes on that line too. Presumed cause: the wrapper the script manager runs scripts in; not looked up. Not measured in LibreWolf.
- **The local test page and `soak.js` never show this:** they load the script without the wrapper. Always time on claude.ai.
- **Above 600 flakes (`CFG.onePicture`) all flakes go into one pixel picture (`openSky`, `stampFlake`, v0.41.0).** Reason: the canvas area is the same in calm and blizzard, only the number of draws grows. Same Chrome tab, 4306 flakes, page + GPU process, share of one thread: 66 and 48 % against 111 and 81 % with single draws. Below 600 single draws are cheaper than a page-sized picture. Look compared at 4x: alike, total brightness within 1 %.
- **Never read a canvas back (`getImageData`)** in the script: LibreWolf's fingerprinting protection returns false pixels (from memory). That is why `stampOf` works the flake shape out by itself.
- If LibreWolf stays heavy: the blown grains (up to 1000 single draws on the front canvas) are next, then a layer of their own for the trees, together with the tree changes.
- `drawGround` keeps the bottom snow as a picture (`bed`) and repaints it only when a column moved > 0.2 px or the shading changed.
- `frontStill()` skips the front canvas while nothing on it can move (4 redraws a second then). Anything new that moves there must be added to its conditions.
- Snow falling off trees and box (`dump`) does not count as busy, or a blizzard runs at 60 fps.
- **Tried, no gain:** resting 20-24 ms on a timer instead of asking for every screen refresh. Chrome answers a late request at once with the previous refresh's time, so there are still two calls per frame.
- **After v0.40.0, all of Chrome with this one tab, share of one core:** snow stopped 5 %, calm 25-30 %, full blizzard 54-63 % (readings vary by ~5 points). Script only: calm ~2-3 %, blizzard ~20 %. The rest is Chrome painting two page-sized canvases.
- **What is left in a blizzard frame (local page, ms):** flakes drawn 3.4, flakes moved 1.5, airflow 0.9, crumbs drawn 0.9, `pile` 0.5, ground shading 0.4.
- The trees cost ~1.3 ms per frame while their limbs move (repaint of the limb pictures). Left alone: the user means to change the trees (2026-12-28).

**LibreWolf claims `devicePixelRatio` 2 on a 1x screen (fingerprinting protection, bugzilla 1554751): always use `sharpness()`, never `devicePixelRatio`.** It takes 2 as false when the clock step is above 10 ms; a real 2x screen under that protection is drawn at 1x, softer. Readout from the user's LibreWolf, v0.42.0, canvas 2938x1848 on a 1920x1080 screen, 4600 flakes, ms per frame:

| | blizzard alone | 10 minutes of snow first |
|---|---|---|
| script in all | 60.3 (16.4 fps) | 61.5 (14.4 fps) |
| box snow and balls drawn | 25.0 | 0.6 |
| trees drawn | 0.7 | 20.3 |
| flakes: put together / copied / drawn | 9.4 / 4.2 / 12.1 | 8.7 / 4.6 / 12.3 |
| bottom snow drawn | 6.6 | 10.2 |
| grains drawn | 0.5 | 0.8 |

**After v0.43.0** (canvas 1469x924, 4675 flakes, 377 grains): 29.6 fps, script 16.1 ms per frame, trees 3.6, flakes 2.9 / 1.0 / 2.8, bottom snow 2.5, box snow 0.3. Task Manager: LibreWolf page process 9.5 -> 3.6 %, main process 1.1 -> 5.1 % (at twice the frame rate; which process is which was inferred from its size, priority and graphics use).

Drawing cost there goes by area, and most of it lands in our own rows, not in "BROWSER PAINTING". A delayed cost can land in a neighbouring row (the 25 and the 20 swap places), so don't trust one row alone.

**Speed readout (v0.42.0):** settings window, "Show the speed readout", or `claudeSnowDay.timing()`. Mean of the last 30 s per part (`lap(name)` books the time since the previous lap; put one after any new part of `frame`/`draw`).
- "browser offers" = calls of `frame` per second. Below ~30 the page or browser is late; the script skips frames only above that.
- "BROWSER PAINTING" = from the end of our frame to the next message task: painting on the page's thread plus any other task that got in between. Canvas work the browser puts off lands there or in another process, not in the "drawn" rows.
- Coarse clock (LibreWolf may round to 16.7 ms or more, from memory): single times are useless, the mean holds if the rounding is random. Tried with a simulated random 16.7 ms clock: close to the exact clock's numbers.

**How to measure by hand:** wrap `requestAnimationFrame` in the page and add up the time of each call; set `claudeSnowDay.state.weather` (`wind`, `toWind`, `flow`, `toFlow`, `left = 1e9`) and `skip(9000)` for a blizzard. For parts, serve a copy with each function wrapped in a timer. For all of Chrome, take the CPU time column of `tasklist /v` twice, 20 s apart.

**User's Task Manager, 2026-12-28:** Chrome and LibreWolf both 8-10 % in a blizzard, ~3 % otherwise. It shows shares of 16 threads, scaled up by the boost clock (4.43 / 3.10 GHz = 1.43x): % x 16 / 1.43 = share of one thread by CPU time. Same Chrome tab in a real blizzard, by CPU time: page 59 %, GPU process 28 % (more than the 54-63 % of the scripted blizzard).
**LibreWolf, same moment (v0.40.0 or older):** page process 66 %, main window process 100 % of a thread, in a row of its own in Task Manager. It drops when another tab is in front (user), and it does use the graphics card (15.5 %).
**After v0.41.0, blizzard, same places:** LibreWolf main process 10.4 -> 1.1 %, its page process 6-8 -> 9.5 % (about one full thread, cause unknown), Chrome in all 7.4-9.6 -> 5.3 %.
