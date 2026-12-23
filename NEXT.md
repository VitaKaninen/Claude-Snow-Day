# Next
- v0.2.0 (2026-12-23) fixes what the live check of the installed v0.1.0 showed: the canvas was `main`'s first child, so claude.ai's padding went to it (no flakes in the top quarter, message box 120 px too high: y 257 instead of 377); also notches left in dug snow.
- Live on v0.1.0 and good: flakes, drift, ground snow, throwing, 61 fps, native-off detection.
- Not yet seen live: v0.2.0 itself. The user must update Tampermonkey's copy; then check on claude.ai/new that `claudeSnowDay.state.box.y` equals the box position with the snow off, and that a grab leaves no notch.
- No GitHub remote (user has not asked to publish); no `@updateURL` until there is one.
