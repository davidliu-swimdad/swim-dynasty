# Projected 2027 Stanford entrants are missing from playable training

[中文](SEASON-COHORT.zh.md)

## Reproduction (main a23cb01 with the v0.3.0 full bundle)
1. Import the complete bundle in a clean Chromium profile. Open Stanford with a start date of September 18, 2027. Do not make any player recruiting decisions.
2. Training Groups shows 17 available swimmers.
3. In Packs, view the projected 2027–28 roster. Stanford has 22 swimmers and lists five entrants. None of those five appears in the playable training roster.
4. In a run started on June 15, 2026, separately check fall enrollment in 2027 and 2028 and state after reload.

## Acceptance
- Define fixed season-pack entrants separately from players or opponent AI commitments. If fixed enrollment is supported, athletes eligible on the same effective date should be trainable and included in recruiting/aid screens; explain any intentional difference in scope or late enrollment.
- Cover both starting directly in fall 2027 and advancing from 2026, then export/restore, year transitions and duplicate prevention.
- Do not let known historical 2028 commitments in the bundle bypass dynamic recruiting. This PR contains QA handoff only.
