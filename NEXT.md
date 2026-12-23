# Next

**Asked for (user, 2026-12-23):** a Tampermonkey script that keeps claude.ai/new's winter snow after Anthropic retires it, behaving like the original. Later corrections: sweeping must roll up a snowball, not push waves; test the bottom snow too.

**State:** v0.6.2 committed, nothing in progress. Checked live in the user's Chrome: box height, flakes, throwing, on/off button, room under "Recents", sweeps on box and bottom (slow/fast, shallow/deep; no waves). The box sweep was compared with a filmstrip of the original.

**Not checked:** the original's bottom snow was never filmed (its code only makes balls on the message box); the user has not yet confirmed v0.6.2 feels right.

**Offered, not answered (optional, do not start unasked):**
- Grow the ball faster: ours ends ~16-21 px radius, the original ~22+ (growth factor in `touchLayer`).
- Let the bottom snow roll up balls too (`gather` only looks at `drift`).

**Working facts**
- Chrome's Tampermonkey tracks the file on disk: save, wait ~10 s, reload; `claudeSnowDay.version` shows what is running.
- In Chrome, Claude's own snow was left off and ours on (the user had it the other way round before the last test).
- No GitHub remote (user has not asked to publish); no `@updateURL` until there is one.
