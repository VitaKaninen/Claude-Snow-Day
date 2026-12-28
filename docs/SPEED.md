# CPU use

Measured in Chrome on claude.ai, 1647x942, the user's settings (bottom depth 200 %, 4 pines), 2026-12-28.

- **Globals are slow under Tampermonkey: keep the `const { Math, performance, ... } = window, undefined = void 0` line at the top.** Without it `feel()` ran 7x slower on claude.ai than on the local page (105 against 15 ms per 300,000 calls), while plain `Math` in the page itself was as fast as anywhere. Blizzard frame ~60 -> 5.5 ms, calm 2.0 -> 0.8 ms. Any other global used in a per-frame or per-column loop goes on that line too. Presumed cause: the wrapper the script manager runs scripts in; not looked up. Not measured in LibreWolf.
- **The local test page and `soak.js` never show this:** they load the script without the wrapper. Always time on claude.ai.
- `drawGround` keeps the bottom snow as a picture (`bed`) and repaints it only when a column moved > 0.2 px or the shading changed.
- `frontStill()` skips the front canvas while nothing on it can move (4 redraws a second then). Anything new that moves there must be added to its conditions.
- Snow falling off trees and box (`dump`) does not count as busy, or a blizzard runs at 60 fps.
- **Tried, no gain:** resting 20-24 ms on a timer instead of asking for every screen refresh. Chrome answers a late request at once with the previous refresh's time, so there are still two calls per frame.
- **After v0.40.0, all of Chrome with this one tab, share of one core:** snow stopped 5 %, calm 25-30 %, full blizzard 54-63 % (readings vary by ~5 points). Script only: calm ~2-3 %, blizzard ~20 %. The rest is Chrome painting two page-sized canvases.
- **What is left in a blizzard frame (local page, ms):** flakes drawn 3.4, flakes moved 1.5, airflow 0.9, crumbs drawn 0.9, `pile` 0.5, ground shading 0.4. WebGL points would help Chrome only: LibreWolf ships with WebGL off (from memory, check first) and showed 0 % GPU in the user's Task Manager, so it probably paints on the CPU. Better for both: paint fewer pixels, e.g. trees kept on a layer redrawn only when they move; do it together with the tree changes.
- The trees cost ~1.3 ms per frame while their limbs move (repaint of the limb pictures). Left alone: the user means to change the trees (2026-12-28).

**How to measure:** wrap `requestAnimationFrame` in the page and add up the time of each call; set `claudeSnowDay.state.weather` (`wind`, `toWind`, `flow`, `toFlow`, `left = 1e9`) and `skip(9000)` for a blizzard. For parts, serve a copy with each function wrapped in a timer. For all of Chrome, take the CPU time column of `tasklist /v` twice, 20 s apart.

**User's Task Manager, 2026-12-28:** Chrome and LibreWolf both 8-10 % in a blizzard, ~3 % otherwise. It shows shares of 16 threads, scaled up by the boost clock (4.43 / 3.10 GHz = 1.43x): % x 16 / 1.43 = share of one thread by CPU time. Same Chrome tab in a real blizzard, by CPU time: page 59 %, GPU process 28 % (more than the 54-63 % of the scripted blizzard).
**LibreWolf, same moment:** page process 66 %, and its main window process pinned at 100 % of a thread, in a row of its own that the user's list missed. It averaged ~26 % over the ~27 min before, so it is not always so. Not proven: that it is the browser painting the snow page without the graphics card. Test asked of the user: does it drop when the snow tab is not in front? If yes, painted area per frame is what matters there.
