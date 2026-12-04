# An open recruiting tab logs a call in the prior week after training advances

[中文](RECRUITING-CALENDAR.zh.md)

## Reproduction
On `2adb764`, use a clean Chromium demo with opponent AI disabled. Open English Recruiting on June 15, then open Training in a second tab and advance to June 22. Return to Recruiting without refreshing and call Demo Candidate A. The call succeeds but is logged on June 15. The dashboard then shows June 22 with 40/40 current-week hours.

PR #5 protects against changes from another Recruiting tab. This is a separate path: advancing Training with opponent AI off does not mutate the recruiting storage revision even though the shared date changes.

## Acceptance
- If the shared week changed, either reject the stale action before charging or synchronize first and apply the action, cost, and log consistently to the current week.
- Cover AI on and off, same- and cross-page play, and date-sensitive actions such as visit/offer deadlines. Preserve the existing two-Recruiting-tab guard.
- Workaround: refresh an open Recruiting tab after advancing Training. This PR is a QA handoff; it does not change persistence logic.
