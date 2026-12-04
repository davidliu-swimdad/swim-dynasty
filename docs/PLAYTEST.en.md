# v0.3.0 offline playtest and handoff

[中文](PLAYTEST.zh.md)

## Verified

- Baseline: v0.3.0 (`333e983`), local HTTP, a fresh Chromium save, and no external game requests. The release's `swim-dynasty-complete.zip` matched the published SHA-256.
- The bundle imported all 16 schools. Stanford started on June 15, 2026, accepted the recommended training, and produced a week-one report. Stanford had 15 calendar entries but no meet data that this bundle could line up and simulate for the team.
- Built-in Demo Invitational: auto lineup filled two slots each in the 100 free, back and fly. At the October 5 weekly checkpoint, the October 2 meet settled and displayed simulated places and splits.
- Recruiting: Stanford stayed selected; a prospect call consumed one hour and $50. Advancing in recruiting moved the training view to June 22, 2026.
- Saves: exported in Chinese, canceled an import in a separate English save without replacing progress, then restored the team, date, 16-school catalog and prospect call. This did not cover a save with opponent AI successfully enabled.

- Chromium mobile viewports at 320, 360, and 390 CSS pixels: before the fix, file pickers on Packs and Recruiting widened the page. After the fix, the full page fits the viewport while the recruiting table remains independently scrollable.

## Fixed here

1. The English training page did not initialize: an ASCII apostrophe in the 2029 NCAA title terminated a single-quoted JavaScript string. Corrected the localization, added complete-bundle translations needed by the generator, and added syntax checks for both inline modules.
2. The meet page now distinguishes calendar entries from playable meets and shows a reference schedule when the team has no playable data. No meet data or simulation rules changed.
3. A premature visit attempt showed an error outside the prospect dialog. Validation feedback now appears in the dialog. The dashboard no longer calls integrated recruiting a standalone preview.

## Codex follow-up

- **P1: Full bundle cannot enable opponent AI (reproduced).** In a clean Chromium save, import the full bundle, enter Stanford, open Recruiting, leave budget/seed/mode at defaults, and click **Enable opponent AI in save**. Actual: writing `swim-dynasty-unified-v1` exceeds the browser storage quota, and opponent AI does not start. Expected: the default setup enables, advances at least one week, survives reload, and can advance after export and restore in a new browser context. Measure serialized state first, then consider separating static recruiting data from mutable season state or using IndexedDB. Keep old saves readable and make failures recoverable rather than suppressing them.
- **P2: Short first-play scenario (UX).** The built-in demo requires 16 weekly advances before the first meet; advancing switches to the weekly report. Add a distinct start-one-week-before-the-meet scenario without changing a normal season or existing save. A new player should be able to choose training, set a lineup, and settle a meet in the opening week, with a clear return to the pending meet after advancing.
- **P2: Weekly report needs a coaching summary (UX).** The first result defaults to the 50 free table, with training details collapsed. Clarify opening baseline versus weekly change, then surface swimmers who may need recovery, notable training changes, and the next meet. Keep results in the context of the simulation.

Not covered: end-to-end offers and commitments, opponent AI persistence after a fix, all 16 teams individually, physical mobile devices or other browsers.
