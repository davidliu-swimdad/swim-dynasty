# Recruiting preview

Choose Recruiting from the main menu. Training and recruiting use individual coaching hours per calendar week: a provisional 60-hour scheduling limit per coach. Each swimming coach records 24 hours of group training; a call costs 1 hour and a funding request 2. Each team has a hypothetical $2,000,000 annual budget shared by scholarships, assistant pay, travel and equipment; head-coach pay is separate. Assistant pay is $70,000 per year and shared staff are not prorated. Simulated 2028 commitments join in fall 2028, train, and enter the 2029 NCAA projection. The interface supports English and Chinese with one shared recruiting save.

The built-in data is fictional. The separately published complete release bundle imports both the 16 school seasons and recruiting data from the training page. Alternatively, use Import recruiting data to select a recruiting ZIP, offline JSON file, or `window.RECRUIT_DATA=…;` data file. The browser saves imported data in IndexedDB; switching to demo data resets recruiting progress. The format requires `schools`, `people`, and optional `schoolCosts`; each school requires `id`, `name`, `roster`, and `history`, and each prospect requires `id`, `name`, and `marks`. Existing season ZIPs are not recruiting data files. Collection workflows and raw snapshots are not included in this repository.

Choose a school to see marks known by the game date, event needs, full cost and projected aid. The list and candidate details show the data pack’s 2028 rank when available; the default order is still by team needs. A successful call keeps the candidate dialog open and updates its call count. Call twice before scheduling a Saturday visit from September through November. Each prospect may visit only one school per weekend and at most five schools. After a visit, make an offer and request a decision. Each school can ask each prospect once per game week, even after reloading or changing the offer. Once the prospect commits or chooses an outside path, they are shown as unavailable for further recruiting actions. A 0% scholarship is allowed; a prospect may still reject a self-funded offer. Calls consume coaching time but no money; advancing a week restores energy. Set an optional deadline or spend energy to request limited additional school funding. Athlete aid and fifth-year status are manually adjustable projections, not actual information.

The opponent recruiting AI is an early, uncalibrated model. The 2027 reservation is estimated from recruiting rank and school costs; retention and budgets are not yet computed from actual contracts and multiseason decisions. Fifth-year projections, funding buffers, and outcomes are game assumptions, not actual admissions, scholarship awards, or athlete decisions.

The separate 16-school AI preview compares a shared annual budget, seed, and top-focused or depth-focused strategy. It models visits, competing offers, and an outside option using opening marks and estimated team budgets. Schools with an unresolved 2027 deficit cannot make funded offers. The preview does not write to the game save or drive opponents in the actual season. Unknown marks are not invented; candidates without marks can receive self-funded opportunities. Candidate rankings can be from a snapshot later than the opening date.

The built-in demo supports manual recruiting but has no ranked prospects for this preview. Import the complete 16-school offline bundle from Training and meets → Packs to compare strategies. The strategy control is preview-only; it does not change live opponent AI.

**Save compatibility:** With the v0.3.0 bundle, use the current game code; the original v0.3.0 code could exceed the browser storage quota when enabling live opponent AI. If another tab changes recruiting, advances the shared calendar, or switches the active school, refresh an open Recruiting page before acting. A stale page blocks the action without charging hours or budget. See the [playtest notes](PLAYTEST.en.md).

After importing the 16-school recruiting pack, choose your school on June 15, 2026 and enable opponent AI in the live save. Other teams then make simulated calls, visits, offers and commitments as weeks advance. AI state and commitments are included in the unified save, and 2028 commitments enroll in fall 2028 under the existing rules. The live game uses the $2 million team budget; other budgets are preview-only. The simplified model uses hypothetical aid and outside choices; schools with a 2027 deficit do not make funded offers, and incomplete rosters and marks affect results.

### Shared calendar and budget (preview)

Advancing a week in either training or recruiting uses the same date and coaching hours. Training catches up when reopened; expired offers are processed when the recruiting page is reopened. After loading a school season, recruiting uses that same school. The game records summer training weeks for all 16 schools, with two weeks off around late August and early September. For other teams, each swimmer has an individual simulated adaptation, weekly training effect and fatigue; rest weeks reduce fatigue. Championship projections use those simulated states and never change historical results.

Assistant salaries, scholarships, recruiting, travel and equipment use the same simulated $2,000,000 annual team budget, with $70,000 per assistant. Explicit diving-only coaches are excluded. Shared men's and women's staff are not yet apportioned, and these figures are not actual salaries. Every season automatically includes $30,000 equipment and $75,000 team travel; each recruiting visit adds $1,500; calls have no separate monetary charge. These are game assumptions, not actual costs. Opening aid estimates are no longer capped at $1,200,000, and existing fifth-year athletes are included in the current year. The game caches local pages when first opened so pages can be switched and reloaded offline; school and recruiting packs must first be imported. The main menu can export and restore a single archive containing both progress and imported data.

### Shared team budget

All 16 teams receive the same annual base budget. Offers are checked against each year from 2028 through 2031. Existing and 2027 recruit aid are simulated estimates. Approved buffer funding currently applies only to 2028; amounts, shared staff allocation and approval rules need calibration.

Existing saves preserve previously entered aid to avoid overwriting player edits. Use “Re-estimate team aid” to apply the new estimates to the entire team; this replaces manual aid amounts but preserves fifth-year projections. Existing roster records lack reliable residency, so their scholarship costs use nonresident estimates. For 2027 recruits with a known home state, the game estimates in-state costs when the states match; this is not verified tuition residency or an actual scholarship award.

Pending AI offers reserve both budget and relevant event needs, releasing them if the recruit chooses another school. Prospects without opening results are excluded from opponent AI recruiting until data is available, rather than assumed to be walk-ons.

Recruits consider prospective visits from schools that remain in contact, can fund a visit, and still have a matching need; they may wait or commit early.

Recruits compare out-of-pocket costs first; when costs are similar, team ranking affects choices while allowing some variation.

There is no fixed season-wide limit on the number of visits a school may host; weekly coaching capacity, budget, team needs and each prospect’s schedule still apply.

Individual-event needs are limited to NCAA championship events. A returning swimmer or 2027 entrant replaces one departing swimmer when their time is within 3%; larger performance losses remain needs. The 3% is a tunable game assumption, and commitments and pending offers reserve matching needs. Relay needs are not yet modeled separately.
Verified relay lead-off times retain their relay marker and can be used for individual-event evaluation. Relay splits without a verified lead-off remain excluded from individual times.

The **This week** panel lists offers expiring within seven days, completed visits to review for an offer, and prospects needing a second call. Open a name to take an action; resolved prospects are excluded.

### Live calendar: visits and recruit decisions

Before scheduling a visit, opponent schools check available needs after pending-offer reservations, estimated aid, and the current season travel budget. A recruit may fill a need within 5% of the departing swimmer's benchmark; each need can still be reserved by only one pending offer. The 5% is a game parameter, not a real coaching standard. Reservations are released when an offer is withdrawn or the recruit chooses elsewhere.

Top-50 prospects compare feasible invitations in the same week by estimated out-of-pocket cost and team swimming rank, with variation. Top-10 prospects who already hold a full offer from a top-five team, or have contacted one with an open need and funding for a full award, generally wait for or prioritize that opportunity. An indication from a call is an estimate, not a binding offer or budget reservation. Early commitments remain possible. Each prospect can visit at most five schools; there is no fixed season-wide school visit limit. These advance indications currently apply to AI-controlled schools; the player-controlled school's pre-visit signals are not separately modeled.

During the season a recruit may choose an abstract outside-school opportunity even without an offer from the 16 modeled teams; an outside option can also compete with modeled offers. Other school has no invented institution name and is counted separately from undecided. Rankings, outside aid, waiting probabilities and timing are provisional; top-10 visit counts are currently low and outside proportions need further testing. Opponent AI does not invent opening marks for prospects without results; such a prospect can still select an abstract outside path.

Live opponent recruiting and the independent AI preview use different models. The rules above and the top-25 summary refer to the live save. Top-25 counts use the offline pack ranking field, which includes ties or retrospective data; outcomes are not real commitments. Updating the game does not recompute existing commitments; enable AI on opening day for a new simulation.


### Group training and visits (local prototype)

During non-rest weeks each attending swimming coach records 24 hours of group training. A school hosting any number of recruits on the same weekend records one eight-hour group visit per coach; travel costs remain per candidate. Canceling the last attendee releases the session; moving someone into an existing session does not double-charge. Live opponent AI and the separate preview use the same group accounting.

The provisional 60-hour limit is a scheduling assumption, not a measured coach workweek. Preparation, administration, future activities, assistant efficiency and sustained workload still need further work. Existing saves retain recorded history; past group training and visits are not retroactively reconstructed.

### Recruiting strategy experiment (not in the player interface)
Experimental opponent AI options are `baseline` (up to eight calls per team per week), `broad` (up to 16, reaching more prospects), `focus` (up to 16, with up to four calls to top-100 prospects who still match a need or have a pending offer), and `adaptive` (switches between broad and focus based on remaining event gaps and scholarship funds). Each call costs one coach-hour and no money; resolved prospects cannot be contacted. A third or fourth call adds 0.18 points each to that school's final offer comparison, capped at 0.36; this provisional effect does not guarantee a commitment. Visit, need and budget rules still apply. Baseline remains the default; there is no player-facing strategy selector yet and all thresholds require calibration.

### 2029 NCAA championship in the season save
After importing school packs, advance to March 12, 2029 and open Meets to set a lineup for the simulated March 14–17 women's swimming championship. Each swimmer may enter up to three individual events; relay lineups require four distinct swimmers or a scratch. From March 19, settle once using the saved lineup and inspect event results and team points. Reloading, switching languages and exporting or restoring a game save retain the lineup and results. The simulated meet includes only imported schools and swimming events; selection, preliminaries and diving are omitted. Results are not historical records.
