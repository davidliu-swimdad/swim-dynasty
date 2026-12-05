# 2029 women's NCAA championship in the season save: QA handoff

[中文](NCAA-2029-SAVE.zh.md)

**Current gap:** Stanford reached March 2029 in the Chromium weekly playtest and the save restored successfully. The 16-school swimming standings under Packs were a separate projection. They did not create a playable meet, lock a lineup, or write a championship result to the save. This handoff does not change the game engine.

## Calendar and scope

The [NCAA dates sheet](https://ncaaorg.s3.amazonaws.com/championships/sports/swimdive/d1/2027-31D1XSW_ChampionshipsDatesandSites.pdf) (July 31, 2026 revision) lists the 2029 women's championship on **March 14–17**, site TBD. Use March 12 for lineup entry and March 19 as the first weekly settlement checkpoint, not as the actual race date. The same sheet lists the 2028 women's championship on **March 22–25 in Austin**.

For the first pass, use up to the 16 bundled schools, 13 individual events and five relays, with explicit swimming-only and simulated-result labels. Do not claim formal selection, diving or prelims. Keep the standalone projection. Do not pass the fixture off as historical results or reuse fixed invitational slots, rounds and scoring without checking championship rules.

## Acceptance walkthrough

1. Open Meets in a reproducible Stanford save on March 12, 2029. Show the correct meet dates and playable roster, including an enrolled simulated 2028 recruit; departed swimmers cannot be entered. Confirm the normal weekly path reaches the same meet.
2. Select a valid default or manual lineup. Save, reload and switch languages; verify event and relay-leg choices persist. Give a clear reason for invalid entries and explicitly show any permitted scratches before settlement.
3. Advance to March 19; settle once using the saved lineup. Show traceable placings, individual and relay points, and the team total. Repeat with the same save and seed for matching results. In a parallel run, make a valid lineup change and verify that the affected event reflects it.
4. Reload and restore an export in a clean browser context. Calendar, lineup, results and totals still match; clicking settlement again cannot duplicate points or reroll results. Existing saves remain readable.
