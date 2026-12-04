# Codex handoff: recruiting persistence and capacity

[中文](RECRUITING-PERSISTENCE.zh.md)

This PR captures steps and acceptance criteria, not a persistence implementation. Keep existing saves readable and test each case separately.

## A. Two open recruiting tabs lose a call count (new reproduction)

1. In one browser profile and at one game URL, use the fictional demo. Open the Chinese recruiting page and then the English recruiting page in a second tab. Select the same school and a prospect with no calls in both.
2. Call once in the Chinese tab. Do not refresh the English tab. Open the same prospect there: it still shows `Calls: 0`. Call again from that tab.
3. Reload the Chinese tab. Available hours dropped from 40 to 38 and other expenses rose from $105,000 to $105,100, but the prospect has only one recorded call. This can prevent the player from meeting the two-call visit requirement.

**Acceptance:** The second action either applies to current state (two calls and two charges) or rejects the stale page before any charge. Also verify edits to two distinct prospects are not lost, state stays consistent across reload, and normal single-tab behavior remains unchanged. Refreshing the display alone is not enough if a stale save can still overwrite state.

**Workaround:** Use one game tab and use its language links to switch languages.

## B. Full-bundle opponent AI exceeds storage quota (existing P1)

In a clean Chromium save, import the complete v0.3.0 ZIP, start Stanford, open Recruiting and, with the default budget, seed and mode, enable opponent AI in the live save. Writing `swim-dynasty-unified-v1` exceeds the browser quota and AI does not start.

**Acceptance:** With the release bundle unchanged, enable AI, advance a week, reload and continue, then export and restore into a separate browser save and continue. Confirm older saves still load and failure leaves no partially written state. Measure serialized state before choosing a new storage model; do not depend on raising the browser quota. See the [playtest report](PLAYTEST.en.md).
