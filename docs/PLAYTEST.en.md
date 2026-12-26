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
4. The full bundle exceeded the browser storage quota when opponent AI was enabled. Unified saves now compact repeated mark fields and restore them on load, including dates, relay flags and source information; legacy saves remain readable. With the complete bundle, a fresh Chrome save enabled AI, advanced from June 15 to June 22 and retained both date and AI after reload. Retest on `f888bcb`: enabled AI with the full bundle, advanced six weeks to July 27, reloaded, then restored the export to a clean English Chromium context and advanced to August 3 with AI still on. Other browser engines were not tested.

## Long run: Stanford to March 2029

On baseline `a23cb01`, using the full bundle and default training without live opponent AI, 145 weekly advances ran from June 15, 2026 to March 26, 2029 (Week 146), with reloads in both intervening summers and no uncaught browser errors. The unified export was 28.5 MB and restored in a clean English Chromium context to Week 146 with the same 12 trainable swimmers.

The standalone 2029 swimming-only projection displayed 16 schools and 18 events. After the weekly run the top three were Virginia 498.5, Texas 422.5, Stanford 376.5; at opening the same teams led with 489, 416, and 382. These are **projection outputs**, not a championship played from the save: Stanford's Meets page still had no playable NCAA meet. Do not interpret the totals as a prediction of the actual 2029 championship. In Offline packs, each projection button moves keyboard focus to the new results heading without changing the saved game.

## Post-merge browser regression (PR #5)

On `2adb764`, an already-open second recruiting tab correctly rejected a call after the other recruiting tab changed the save. Training reset preserved the shared date through reload. Stanford showed 22 trainable swimmers on September 18, 2027 and still showed 22 after reload.

At that baseline, a different cross-page case was still open: with opponent AI off, advancing Training left Recruiting on the old date. This was fixed in PR #7 (see Cross-page recruiting regression below). If Recruiting tells you the shared date changed, refresh it before making decisions.

An existing offline cache could keep serving pre-merge pages after a normal online visit. The offline shell version was bumped. Reopen while the local server is running before going offline; no save reset is required.

## Codex follow-up

- **Shipped: one-week quick demo.** On the main menu, use the one-week demo to plan training, advance once, and set and settle a lineup in Meet without changing your main save. See the December 8 playtest below.
- **P2: Weekly report needs a coaching summary (UX).** The first result defaults to the 50 free table, with training details collapsed. Clarify opening baseline versus weekly change, then surface swimmers who may need recovery, notable training changes, and the next meet. Keep results in the context of the simulation.

Not covered: end-to-end offers and commitments, cross-browser UI restore with opponent AI, all 16 teams individually, mobile, or other browsers.

## Cross-page recruiting regression

With a new Chromium save and opponent AI off, advancing Training from June 15 to June 22 formerly let an already-open Recruiting dialog charge and log a call on June 15. The open page now blocks the call and tells the player to refresh; the same call after refresh is recorded on June 22. With opponent AI on and the complete v0.3.0 bundle, the Chinese Recruiting page also blocked a stale visit attempt after Training advanced. After refresh, Recruiting could advance the week normally. A Stanford save exported in Chinese was restored in a clean English profile with its date, school, and opponent AI intact. The English demo auto-lineup also settled after switching to Chinese on October 5.

## Recruiting playtest: three coaching perspectives

Using Chromium and the 16-school v0.3.0 bundle on main after the one-week demo merge, we switched between Stanford, Virginia and Minnesota. Each school charged its own hours and operating budget for calls. Virginia and Minnesota could visit the same prospect on different Saturdays and make offers only after their own visit; attempting the same weekend was correctly rejected.

On the baseline, a discarded Stanford decision could be retried in the same week after reload, and Virginia could still pay to call the recruit after she committed to Stanford. The proposed fix retains the last request week across reloads and displays and blocks already-resolved prospects. Verified that a request can succeed the following week and that going back to Virginia in Chinese cannot charge for the committed recruit.

A separate main-branch change calculates team gaps once for each search render and defaults the visit picker to the next in-window Saturday. In this test, a search plus clear took about 380–615 ms before the change and 60–80 ms after it. This is a local Chromium measurement, not a cross-device benchmark. The picker default is not a guarantee of an available slot with the prospect.

## December 8: preview strategies and first-run usability

On main `7f4278b`, two clean Chromium profiles at 320 and 390 px completed the one-week demo: auto-group training in English, manual keyboard allocation in Chinese, then auto-lineup and scoring after advancing from September 28 to October 5. Home, training, meet, recruiting and design pages did not overflow the viewport. With the complete v0.3.0 bundle, Stanford advanced from June 15 to June 22 with live opponent AI enabled; a Chinese unified export restored the same school and week in a clean English profile.

With the preset seed, the independent preview tested Top and Depth at $2 million, then Depth at $1.5 million. All three runs had 300 ranked candidates with marks. In the Minnesota row, Depth produced 30 commitments versus 29 for Top at $2 million, and 12 in the lower-budget Depth run. These are results of this preview and seed, not a prediction or a ranking of schools. Top/Depth do not change the live opponent AI. On a clean built-in demo the preview previously silently showed zero candidates despite manual candidates being visible; it now explains the distinction and points to the full bundle.


## Stanford school-office multi-season local playtest

The 16-school bundle and the game's weekly calendar were used from June 2026 through June 2029. Prospects and withdrawn commitments were fictional test scenarios: one retained three commitments, the other withdrew two. This exercises rules and weekly settlement, not a complete manually played recruiting campaign, every meet, or a 2029 NCAA final. The browser was also used to advance summer training week by week and export and reimport the save.

In the honoring scenario the 2027 review met four of five targets: projected fifth among the 16 schools, 100% relay continuity, 100 trust, three commitments against four, and 88% individual-event continuity. It remained provisional without an official NCAA result. In the withdrawal scenario, two incidents reduced trust from 100 to 60; the school discussed recruiting and trust on November 2, opened a search November 30, and promoted an assistant December 28, effective January 4, 2027. Assistant payroll fell from $140,000 to about $108,932 for that season after proration; head-coach pay remains outside the team budget.

Fixes preserve commitments in dated historical reviews after a later withdrawal, avoid 2028-class recruiting targets for unmodeled later classes, carry an unfinished search across seasons, and avoid repeatedly dismissing a successor for a predecessor's trust incidents. Recruiting concerns no longer arise early in the visit season simply because three of four target commitments have been secured. During the season they begin in November when fewer than half the target commitments are secured; the final annual review still applies the complete target.

Limits: opponent rankings and relays are simulated projections, not official results. Future recruiting classes, annual aid and the real meet calendar are incomplete. The multi-season rule playtest used the existing individual summer-training model; the detailed training page was not manually advanced through all three seasons. Calibration requires more scenarios.

## Weekly interface playtest: 2026–2027 checkpoint

An isolated save started on June 15, 2026 with opponent recruiting enabled. Four prospects were contacted and visited; training was advanced week by week to June 21, 2027. In this simulated run Reina Liu and Gabi Brito accepted full awards at Stanford, while the other two chose elsewhere. The school raised a recruiting concern in November 2026 and held a meeting. The first annual review met four of five targets (ranking is a provisional 16-school trial projection); the school proposed a $2,050,000 budget.

The playtest found that an extreme proposal could induce a school counteroffer with both more funding and weaker goals. This was fixed and a migration test added for existing negotiations. The training page now offers four-week advancement with separate weekly settlement and saves, stopping early at a new school concern or annual boundary. The same save was continued in the interface playtest below.

## Stanford three-season interface playtest and final

The same save advanced weekly from June 2026 to March 19, 2029. Four-week advancement still settles and saves each individual week, stopping for a school concern or annual boundary. Deliberately unreasonable demands triggered a 2027 coaching search; fictional assistant Coach 01 was promoted effective July 26, 2027. The 2028 annual review met all five targets and renewed the team budget at $2,050,000. Reina Liu and Gabi Brito joined in 2028 under the simulated commitments and appeared in training reports.

The 2029 NCAA simulation placed Stanford first with 577 points, Virginia second with 532 and Texas third with 419. It covers swimming events for the 16 imported schools only, without diving, preliminaries or other schools; it is not a complete real-world prediction. The final, calendar and successor were exported and restored in the browser.

Fixes address browser quota exhaustion, repeated decompression freezing the final-week page, showing a completed final before persistence, and fixed coach names after replacement. This playthrough does not calibrate every decision or random seed. It predates the fictional recruiting classes now generated for 2029 and later. A projected program rank is not a championship result settled in the save.

## Coaching staff, negotiations, and hiring regression tests

The annual review and budget use saved championship standings, including after an autoplay takeover. A practice projection does not stand in for a settled championship. In Athletics Department, proposal validation and counteroffers appear next to the negotiation buttons. An invalid proposal keeps your entries and uses no coach hours. A valid counteroffer keeps keyboard focus on Submit proposal so you can revise your terms or accept the school’s offer.

When you save or update the annual review with the keyboard, focus moves to the review heading so you can read the updated result.

Select **Meet with school** to discuss a concern once that week. It costs two head-coach hours; a signing shortfall closes once discussed, while other concerns may still need better evidence. With the keyboard, focus moves to the confirmation message after the meeting is recorded.

Staffing and recruiting use the same four-year scholarship reservations, including signed AI commitments, overlapping classes, and class-specific buffers. A pay increase or new hire starts the following Monday. The first season uses prorated payroll and future seasons reserve the full annual increase. Assistant dismissal asks for confirmation and takes effect the following Monday. Cancelling leaves the staff and payroll unchanged.

Uncontested concessions now have a ceiling equivalent to $50,000 in team budget or $10,000 in head-coach salary. The school credits at most one extra recruit, ten percentage points of roster continuity, and two places beyond an assessed ranking. Recruiting goals for a class outside the simulation carry no bargaining value. These are gameplay settings.

The school compares associate coaches for the acting role using the team's goals and checks that they will still be available on the appointment date. If a performance-related search crosses June 15, the original player still moves to spectating when the successor takes office. Failed renewal talks incur no severance. A coach's market credit follows them across appointments, and cancelling a scheduled hire restores the preceding contract. Market feedback appears beside the hiring controls. With the keyboard, submitting a candidate offer or recording an interview keeps focus on that candidate’s interview button; after a selection or withdrawal, focus moves to the market confirmation. Failed market actions keep the current input and display the reason beside the controls without losing keyboard focus.

In the 16-school opening roster audit, two to six swimming assistants cost $165,000–$470,000 per year, or 8.25%–23.5% of the $2 million opening budget. Initial assistant contributions raise the training multiplier by 1.58%–2.52%. Staff count therefore has a larger immediate effect on payroll and available hours than on training quality.

Two offline engine runs used the 16-school bundle and advanced 158 weeks to June 18, 2029. The accepted-contract run (seed 98765) recorded 10 school meetings across Virginia, Michigan and Minnesota. The failed-renewal run (seed 11) recorded 12 meetings and three replacements. Both March 2029 swimming projections ranked those schools second, eleventh and sixteenth, respectively. The accepted-contract run showed a $24,969 opening-year shortfall for Virginia before visit costs, driven by estimated existing aid, staff payroll and fixed operating costs.

## Chrome offline playtest and Virginia's opening deficit

The public v0.3.0 ZIP was used in a fresh Chrome profile. Chrome loaded the game shell into its service-worker cache first. The test then stopped the local HTTP server, enabled browser-wide offline mode for the game tab, and confirmed an uncached request failed before importing the ZIP. The bundle imported all 16 schools.

Virginia opened with a $2,000,000 team budget and a projected $24,969 deficit. Recruiting calls and regular training still work. A new $1,500 campus visit is blocked while the team is over budget. The recruiting dashboard links to coaching staff and the school agreement when it shows a shortfall.

| Opening decision | Projected current-season balance |
| --- | ---: |
| Reduce one fictional assistant's annual salary from $70,000 to $40,000, effective next Monday | $4,455 |
| Dismiss that assistant effective next Monday | $43,688 |
| During opening negotiations, secure $30,000 in additional team funding with the other targets unchanged | $5,031 |

The main playthrough kept the $2 million agreement and used the pay cut. Booking a visit reduced the balance to $2,955. Moving the booking to another Saturday kept the same total charge. The athlete completed the visit and received a 25% offer for the 2028 entering class. The recruiting budget shows current-season visit costs separately and uses any school agreement already in effect on the current game date.

After advancing the shared calendar to June 21, 2027, the assistant recruited from Minnesota took over as Virginia's head coach. Minnesota's active staff list removed the outgoing coach. Virginia's school agreement showed a $150,000 head-coach salary and a $2 million team budget with no buyout. The exported save was restored after clearing game storage in the test profile. The renewed appointment, assistant pay, recruiting record, and calendar persisted, and the restored game advanced offline to June 28, 2027. The English and Chinese pages both loaded while the HTTP server was stopped.

## Expired offers and tuition residency audit

Unaccepted offers release their scholarship reservations when their recruiting class closes. The budget applies that cutoff even before the recruiting dashboard is opened. An accepted commitment remains reserved during its four planned years. Archived opponent offers from older saves also release their pending amounts.

The 16-school audit covered 457 roster entries, including 390 swimmers and 67 divers. Public hometown evidence was available for 456 entries. The audit did not establish individual tuition classification. The scholarship estimates use an evidenced in-state classification when available and preserve the original scholarship fractions. Players with only a hometown result appear separately in the roster. The public-school fallback uses the out-of-state estimate. Stanford and USC use one rate. Wisconsin's tuition and fees were verified with its bursar, and the complete cost-of-attendance estimate still uses a secondary source.

The updated bundle was imported in offline Chrome. Virginia still opened with a $24,969.50 deficit. In the original save, removing the expired 25% offer raised the 2028–29 balance from $567,211 to $588,032.50 and the 2029–30 balance from $941,998 to $962,819.50. In the two-recruit save, their $166,572 annual commitment stayed in the budget. Its corresponding balances were $421,460.50 and $796,247.50. Both kept the $2 million team budget. The replay produced 607 and 632 championship points respectively. The original ended with a final 2/2 review, and the two-recruit review remained provisional at 2/4 pending relay evidence for the 2030 class.

## Annual ranking budgets, 2027–2029

The weekly playtest advanced 158 weeks in each of six runs. All 16 schools used the same recruiting rules, seed pairs 11, 37 and 101, and a negotiation policy requesting $25,000 above the school offer. The control removed the ranking adjustment while retaining review adjustments. The $75,000 scenario applied the ranking adjustment to opening and subsequent seasons. The first two championships used spring trial simulations. The 2029 run used the championship scorer with automatic lineups. The test harness held game state in memory.

| Spring | Mean recruiting commitments, flat / ranked | Share for the opening top four, flat / ranked |
|---|---:|---:|
| 2027 | 56.7 / 67.3 | 10.6% / 22.3% |
| 2028 | 63.7 / 60.3 | 24.6% / 23.8% |
| 2029 | 50.3 / 54.3 | 34.4% / 30.1% |

Spring recruiting counts reflect the cycle run during that school year. Only the 2028 incoming class from those cycles was eligible for the 2029 championship. Virginia won all three ranked-budget runs and one flat-budget run. The opening top four accounted for four of the final top-four places in every ranked-budget run and three in every control run. This shows a competitive advantage in this sample, while recruiting concentration declined by the third cycle. Keep the $75,000 spread provisional.

The launch budget for Virginia was $2.063 million after negotiation in the ranked scenario and $2.025 million in the control. The first cycle produced 6.67 commitments per ranked run and zero in the control. The rollover now applies the correct year's operating balance, and a later signed budget updates the recruiting ledger once.

In Groups, using Enter or Space on a group button moves the swimmer and puts keyboard focus on their name in the destination group. The new assignment stays after a reload. When changing the number of groups with the keyboard, focus remains on the chosen group count. Reducing the count moves swimmers from removed groups into Group 1; confirm if any of those groups had pool or dryland allocations.
# Weekly recruiting performance

`node tools/benchmark-weekly.cjs 26 /tmp/swim-weekly-state.json` runs the bundled 16-school pack with seed 20261201, reporting each `Dynasty.advance()` duration and a SHA-256 state hash. Use the same pack and command on both revisions. The snapshot (and its hash) captures recruiting AI, commitments, and school state on December 7, 2026, if the run reaches that date. The 26-week example measures through December 14, but compares only that December 7 checkpoint. If the run ends before December 7, the snapshot contains the full state at the end of the run. Compare matching dates and scopes, not just the hashes. It uses the automatic-play worker in Node; browser timing can differ.

Recruiting reuses a prospect's best marks only during one synchronous weekly step, then discards the cache. Topic calls evaluate only the selected topic. This does not cache budgets, offers, needs, or results across weeks; an edited mark or a reloaded save is evaluated afresh. The paired 26-week local runs matched at the December 7 recruiting checkpoint. On one Chrome run the first two weeks fell from 86.8/66.1 ms to 60.5/39.0 ms; device and load affect timings, so these numbers are not a performance guarantee.

## Autoplay workload diagnostics

Autoplay diagnostics record all schools by settled week and coach in `workload`. Training, recruiting calls, hosting, bonus research, retention, commitment maintenance, flips, transfer calls and skill research share a 60-hour weekly limit per coach. Each attending coach spends 24 hours on non-rest weeks training and eight hours per hosted session regardless of visitor count. Group by school and staff slot for averages. The head slot may change hands. All automatic coaches use the same skill research, fifth-year, retention, relationship and transfer outreach routines subject to strategy, resources and eligibility. Meet duties, travel and some administration remain unpriced.

### Training preparation

Choose **Training resources** and **Default team load** independently on the home page. Autoplay schedules two staff hours per training week for standard preparation or ten for extra preparation, subject to available hours. Paid preparation of h hours applies a multiplier of 1 + 0.38 × h / (6 + h) to increase gains or reduce losses and slows fatigue buildup. It no longer raises load. In-season development uses 58% of summer pace. Rest weeks pause training and research.

The default is **Standard**. **Increased** uses the existing individual push plan. It adds 0.13 to load and multiplies the training gain term by 1.2, with extra fatigue and overload risk. It changes intensity within the scheduled hours. Scheduled prevention and rehab take precedence, then individual choices, then reviewed recommendations under Individualized, then the team default. Increased load applies once. Pick **Standard** for a swimmer to opt out or **Follow team plan** to resume the default.

Under **Coaching staff → This week**, changing the team default restarts the review period only for swimmers who follow it. Spectating and takeover use the saved load. Older saves default to Standard. The weekly autoplay log separates paid preparation, the default load and the number on increased load among swimmers who actually trained. Missed weeks due to injury or rehab do not count as training.

New swimmers may regress during their first ten training weeks. Steady progress, plateaus and breakthroughs vary by swimmer. On the staff page, schedule preparation or one two-hour individual session per swimmer per week. Automatic individual instruction targets up to four swimmers, prioritizing plateaus and adjustment while accounting for recent sessions. Coaching during a plateau gives a 35% chance of a breakthrough for the next four training weeks. These are game assumptions.

### Teaching and swimmer support

Coaches learn from active 100-yard stroke specialists and accelerate learning through review. Knowledge follows the coach. Swimmers receive group instruction in their strongest relative 100-yard stroke. Focused practice takes priority without duplicate instruction in that stroke. Simulated learning response varies by swimmer and specialty independently of existing marks. Progress slows near mastery.

Morale and confidence affect training gains and race times. Loyalty still influences departure decisions. Missing a major lineup, a broken lineup promise or sustained training strain may trigger a concern. In Swimmer relationships, spend two hours on support once per concern. Automatic coaches prioritize low morale. Expand a training week to see conversations and changes. Unaddressed concerns expire after eight weeks and ratings gradually return toward neutral. These are fictional game mechanics.

### Priorities and persistent concerns

Lineup disappointment depends on swimming and racing priorities. Persistent strain reflects development and academics, while broken promises reflect stability and aid priorities. Unresolved concerns reduce loyalty at three, five and seven weeks, capped at twelve points per season. Support stops further losses without refunding all past losses. Transfer intent and annual reviews use the existing loyalty calculation without a second penalty.

Recruiting, flips and transfer comparisons use the staff's stroke knowledge. Only the best relative performance per stroke counts, based on eligible SCY times known at the time and event benchmarks. IM uses all four strokes. Coaching fit adds up to 0.12 to projected development before weighting for individual swimming and training priorities. Racing opportunity and net cost remain separate.

### Department bridge credit

Pending incoming portal offers can be upgraded to full aid. Head coach trust of 60, 75, 85 and 95 unlocks 1%, 2%, 3% and 5% of the annual budget. Spending 2, 4 or 8 head coach hours unlocks 10%, 40% or 100% of that ceiling, including earlier draws this season. Only the current gap is borrowed. Future aid and next year's repayment must fit. Contact and a competing full offer are required for an allowance. Released funds repay principal first, without interest. Outstanding principal is charged once to the team next season. Credit never releases a roster spot. Players and autoplay opponents use the same trust, workload, budget and repayment rules; an opponent requests credit only when its strategy judges the reinforcement worthwhile.

### Delegation and rapport

Autoplay offers automatic assignment, head-led work, delegation and delegation with head coach review. This covers routine specialty research, support conversations and the first two fall recruiting calls each week. Remaining calls follow staff availability. Review costs one head hour per research session, support conversation or weekly opening call batch. Research review shares experience. Calls proceed without a review bonus if the head lacks time.

Research aptitude defaults to training ability, communication to the average of management and recruiting, and negotiation to management for counteroffers. Shared practice and individual conversations build coach–swimmer rapport, which affects support outcomes. Choose the counselor and review option under Swimmer relationships in recruiting. These are simulated values.

Potential, adaptation and recovery are stable fictional traits keyed to swimmer identity. Coaches obtain load guidance after six training weeks. Eight-week progress checks use season-adjusted gains without an extra race. Tutoring and support conversations provide feedback for four weeks. Individualized training uses the combined plan’s staff allowance and chooses recovery, technique, normal or higher load based on observations. Review every eight training weeks, skipping rest weeks. The check uses season-adjusted progress. Training ability, relevant specialty knowledge, rapport and repeated observation affect judgment error. Individualized mode reassesses progress and strain. Manual load increases and reductions revert to the team plan at review. Manual standard and technique choices persist. Review costs one coach hour per swimmer and is skipped if unavailable. Warning intervention costs two hours per swimmer per week. Injury, rehabilitation and return monitoring cost one hour each week. Only one session per swimmer per week is charged. Recovery management and injury prevention expertise affect intervention. Warnings may clear or lead to injury. Minor and moderate injuries cost 2–3 and 4–6 training weeks respectively, then 2–3 weeks of rehab. Major injuries require three consecutive high-strain training weeks without prevention during an alert. They cost 12 weeks out and 4–6 weeks of rehab. Normal training and racing pause throughout. Recovery and prevention expertise reduce missed and false alerts. From February 1 through March 25 choose weekly policy in the coaching panel before scheduling care. Continue preparation, reduce load, or assess risk. Three consecutive signals are necessary but insufficient. Accumulated risk must also cross a threshold. Strain, recovery and previous injuries affect the balance. Automatic decisions weigh conference versus NCAA stakes, top-three depth and replacement gaps from available SCY marks, swimming priorities, fatigue and previous flags. Form and preparation evolve separately. Reducing load may restore form while sacrificing preparation. Both affect race times only during championship season. False alarms can cost hours and continuing can cost availability. Relapse is possible during the first five weeks back.

### Championship coaching styles

Automatic decisions use a title-first, development, cautious or flexible style. The default is stable for a school and head coach ID. Contract rank targets, open concerns, replacement searches and available projection shortfalls influence risk taking. Missing forecasts add no rank pressure. Flexible coaches respond more strongly to school pressure. Explicit choices to continue or reduce load override automatic decisions. Major injury costs 10 loyalty and 5 trust for missed or unchecked warnings, 12 and 7 for an unfunded care session due to limited hours, or 18 and 12 for knowingly continuing. The last deliberate override in the episode takes precedence. Charge once per injury. Title-first coaches focus outreach, immediate transfers, breakthrough coaching and relay exchanges. Development coaches broaden outreach and emphasize adaptation and turns. Cautious coaches restrict transfer and fifth-year offers and rotate research. Development and cautious coaches allow one additional weekly support session. Flexible coaches follow annual plans. Hours and budget still apply. These are simulation assumptions.
After a coach leaves, **Continue as spectator** uses the saved training resources, team load and coach assignments. These are not editable in spectator mode; copied diagnostics marks their source as `saved-career` instead of listing new selections. To make changes, take over in a separate manual save.

On a phone, open a swimmer’s row under **This week** to change her training load. The row stays open after you select a plan, so you can check the saved choice before moving on.

### Automatic staff assignments

Available time accounts for reserved training and visit hours. Preparation favors training and management, tutoring and reassessment favor training, research uses research ability, counseling favors communication, and injury care uses recovery and prevention. Relevant expertise and coach bonds contribute when the specialty and swimmer are known. Recruiting assignments give a preference only for recruiting tasks. Explicit head or assistant assignments retain their constraints. Preparation has no extra growth multiplier.

Individual tutoring still takes two hours. The assigned coach’s training ability, research and rapport combine with swimmer adaptation and specialty fit. A multiplier from 0.55 to 1.65 scales only the additional training benefit and plateau breakthrough probability. Regular training, load and injury parameters stay unchanged. Older plans without a recorded tutor use 1.0.

### Shared credit and offline recovery

In Recruiting → Department credit, select a purpose and enter the full current expense. Enter zero to cover an existing deficit. Visits, retention, payroll, equipment, travel, aid, athlete support and other costs share one seasonal limit. After funding, pay the expense separately. The loan cannot replace future scholarship coverage. To upgrade an incoming portal offer directly, review cash, principal, next-year reduction and head hours before confirming. Canceling costs nothing.

Automatic coaches protect travel for twice the signing plan plus two additional visitors. Only completed visits cost money. Coaches can request a shortfall draw based on contacted prospects, subject to trust, time and next-year repayment capacity. Title-focused individual instruction prioritizes competitive swimmers on a plateau.

If the 16-school download fails, the cached demo remains playable offline. Reconnect and reload the home page. Verify all 16 schools appear before disconnecting.

### Late takeover and training groups

Take over after 64 settled autoplay weeks. The training page replays the branch through September 6, 2027, shows progress and enables group changes when ready. Check summer breaks, arrivals, departures and accepted fifth years. Move a swimmer by keyboard and reload. The group change should persist and past weekly results should stay unchanged. The spectator timeline remains separate. Spectator tabs show the run’s seed in their title and heading so two runs for the same school are easy to tell apart.

### Matched playtests

Use the bundled 16-school pack and seeds 11, 37, 101, 65537 and 98765. Advance 169 weeks from June 15, 2026 to September 10, 2029 with assistants under head coach review. These are game simulations. Each comparison held the other policy constant to separate training effects from changes in call order.

**Training choices (#41)** Run five seeds each for Stanford, Virginia and Tennessee, giving 15 runs per row. Moving from two to ten planned hours of preparation per training week raised paid hours per run from 322 to 1,610. Fix each opening swimmer's best event relative to the opening field leader and compare the 599 NCAA starts common to all four settings. A PB must beat that swimmer's prior valid SCY best and earlier simulated championship times. Count new transitions to injury absence and missed swimmer-weeks including rehab over three complete seasons. Points are means per school per championship. Weekly work averages use coach-weeks at the selected schools, counting assistants individually.

| Plan | PBs | Injuries per 1,000 swimmer-weeks | Missed swimmer-weeks | NCAA points | Weekly hours, head / assistant |
| --- | ---: | ---: | ---: | ---: | ---: |
| Standard | 573 | 1.36 | 438 | 403.64 | 26.79 / 27.04 |
| Preparation only | 581 | 1.18 | 381 | 430.61 | 27.83 / 28.59 |
| Increased load only | 545 | 1.47 | 474 | 404.27 | 26.83 / 27.07 |
| Both | 569 | 1.42 | 459 | 426.89 | 27.91 / 28.67 |

**Targeted follow-ups (#45)** Across 15 pairs for Michigan, Georgia and Stanford, the two classes that reached signing (2028 and 2029) used identical weekly call hours within each pair, totaling 13,612 hours per policy. Calls on pending offers rose from 490 to 512. Third or fourth calls went from 201 to 202 and later calls from 289 to 310. Both policies signed 101 swimmers, with 94 qualifying for school targets and 75 event gaps filled at signing. That gives 0.742 signings and 0.551 gaps filled per 100 call hours. Moving follow-ups earlier did not improve signings in this sample. Check actual decision margins alongside hours.

**Week 64 takeover (#46)** With Stanford, Broad and seed 65537, the same fork took 61.59 seconds before the fix and 2.55 seconds afterward to show the first roster card in single offline Chromium runs at 390 px in English. Unified save reads fell from 1,086 to 11. The 320 px Chinese run took 2.60 seconds. Both showed 23 swimmers including two accepted fifth years and retained 61 weeks of timed tests. Hardware and concurrent activity affect timing.
