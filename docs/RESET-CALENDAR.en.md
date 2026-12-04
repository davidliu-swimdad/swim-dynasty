# A restart jumps back to the old date on reload

[中文](RESET-CALENDAR.zh.md)

## Reproduction (main a23cb01; clean Chromium; built-in demo)
1. On Training, advance three weeks from June 15, 2026 and wait for the July 6 (Week 4) settlement.
2. Click **Restart save** (Chinese: 重开存档) and confirm clearing training and meet progress. The page reports a new save and displays June 15 (Week 1).
3. Reload Training. It returns to July 6 (Week 4); Recruiting also shows July 6.

Training and Recruiting share a calendar, but the restart creates a contradictory date and new-save confirmation. The confirmation does not explain that the shared date survives or training will catch up.

## Acceptance
- Choose and label one behavior: either restart the entire save with the shared date and recruiting, or reset training only and continue showing the shared date immediately without presenting it as a new save.
- Cancel is non-mutating. After confirmation, dates remain consistent across refresh and page changes. Verify both locales and export/restore.
- Prefer a scoped fix. If the action clears the whole save, remind the player to export a backup. This branch contains QA handoff only.
