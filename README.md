# Swim Dynasty

[中文](README.zh.md) · [Game design](docs/design.en.html) · [Playtest notes](docs/PLAYTEST.en.md)

Swim Dynasty is an offline college swimming coaching game. Assign training groups, plan pool and dryland sessions, advance weekly, and build race lineups.

```sh
git clone https://github.com/davidliu-swimdad/swim-dynasty.git
cd swim-dynasty
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [English](http://127.0.0.1:8000/en.html) or [中文](http://127.0.0.1:8000/). Use the language links at the top to switch while keeping the same browser save. Use a recent Chromium browser for folder imports and ZIP decompression. Once cloned, the game and bundled demo run without internet access. Keep the local server running and use the same host and port each time: browser saves belong to that address. Export a backup before switching browsers, profiles, or addresses.

**No setup inside the game:** On the home page, choose a school and click **Start autoplay**. It uses the bundled 16-school data unless you already imported a complete pack. It advances an isolated run through September 2029; expand the timeline to review visits, offers, meets, transfers, and school reviews. Use **Copy diagnostic report** before reloading or switching languages if you want to keep the run details. Meet points are displayed to at most two decimal places; rankings and diagnostic scores retain full precision. It does not change your manual save. The diagnostic report contains athlete names and simulated recruiting outcomes; do not paste it into a public issue. Transfer contacts, commitment maintenance, and potential flip contacts are grouped separately by season; expand each summary for individual calls, hours, topics, responses, and affinity with your school.

**Profile editor** — Under Manual coaching, select a school and person. Save to the current game or set this person’s long-term defaults for new manual and autoplay games in this browser. Takeovers retain saved values. If another tab changes the save or defaults, reload the profile editor before saving again. [Attributes and race timing](docs/RECRUITING.en.md#profile-editor). Visit logs show the number of calls, affinity, and an estimate based on observed responses, rather than revealing hidden preferences as facts. Expand a recruit for the recorded topic, response and affinity change for each call; details absent from older saves are marked unavailable. Swimmers with the same name are counted separately when their profiles are distinct.

**Want to coach the team yourself?** Under **Manual coaching**, choose **One-week match demo**. Plan training, open **Meet** to set the lineup, advance one week, then choose **Simulate and score meet**. This fictional demo needs no download and leaves your main save untouched. Use Tab and Enter or Space to set the lineup without a mouse.

The initial manual save starts with a fictional team. To manage a real school in manual mode, download `swim-dynasty-complete.zip` from the [latest release](https://github.com/davidliu-swimdad/swim-dynasty/releases/latest), open **Manual coaching → Training → Packs**, then choose **Import complete offline bundle**. Select the ZIP itself; the game verifies it and imports all 16 schools and the recruiting data. Choose a school's **Start this season** button and start on June 15, 2026. You can also select the repository's `packs/` folder to load the fictional demo.

**Pool and dryland plans:** Both use the same groups but have separate 100% capacity limits per group. You can leave some capacity unused. A dryland-only plan leaves the pool plan empty; automatic pool planning is a fallback only when both plans are empty. Applying weekly advice with the keyboard keeps focus on the advice button; matching-stroke dryland plans carry over. The weekly report lists every swimmer with a simulated time in the selected event, including changes since opening and last week. It shows net dryland fatigue separately from the overall change. In Groups, the open swimmer profile closes when that swimmer leaves the current roster; past training history is retained.

If a custom start date leaves a school without opening swim times, the pack card shows why. Pick a later date or use the provided default and try again.

**Schedule vs. playable meets:** The complete bundle supplies school calendars and recruiting data. To set a lineup and simulate a meet, the school also needs compatible meet data. To try a playable meet without a separate meet ZIP, keep or return to the built-in fictional team, open **Meets → Demo Invitational**, use **AI auto lineup**, and advance weeks until the meet can be settled. Demo Invitational reference times are fictional, not official meet results. Imported meet ZIPs display the reference results supplied by the pack; importing a file does not independently verify its source. Reimporting the same meet ID and version retains the saved lineups, results and reference data. Use a new version for corrected data; the meet picker shows each version.

**2029 NCAA projection:** After importing the complete bundle, open **Training and meets → Packs**, then scroll below the schools to the standalone projection. Use the four **View** buttons to reach 2029 standings. The projection covers 13 individual events and five relays among the 16 imported schools, without diving, qualification, or prelims. It does not advance the playable calendar or add a playable championship meet.

**Play the 2029 NCAA championship in your save:** After importing school packs, open **Meets** in the week of March 12, 2029 to set the lineup. Settle the saved meet from March 19. See the [championship guide](docs/RECRUITING.en.md#2029-ncaa-championship-in-the-season-save).

**School and Coaching Staff:** Use **School** to negotiate your annual agreement or review the previous season. Fill in every visible proposal field; type 0 explicitly for a zero target. Open **Coaching Staff** to hire, dismiss or assign fictional assistants. See the [school and staff guide](docs/RECRUITING.en.md#school-negotiations-and-annual-review).

If a game update cannot download the bundled 16-school pack, autoplay can use the previously cached compatible pack and shows that it has done so. Reconnect and reload to retry the newer pack. Game files load from the current shell. The replacement must pass the same manifest, member checksum and 16-school identity checks as import before the old cache is removed; an unrelated or corrupt ZIP is not a usable update.

Versioned offline packs can be attached to [GitHub Releases](https://github.com/davidliu-swimdad/swim-dynasty/releases). The data collection pipeline runs separately. This repository includes the game, its localization, design, and fictional demo.

**Maintaining both training languages:** Edit the checked-in `training.zh.html` and `training.en.html` together, keeping behavior and visible copy in sync. The old dictionary-based `tools/build_english.py` and `tools/english.txt` are not up to date with the shipped pages; the generator currently stops on missing translations. Do not use it to overwrite the reviewed English page or bypass its translation check. Run `node --test tests/*.test.js`, then open both training pages in a browser, switch languages, and verify the changed behavior and shared save.

## Recruiting and saves

**Try recruiting without importing anything:** In a fresh browser profile, open **Recruiting** to see the fictional Demo University and three prospects. The separate **Reset recruiting to demo** button is not a preview: it resets local recruiting progress, removes imported recruiting data, and cancels upcoming visits. Export a game save first if you want to keep your progress. A separate recruiting-data import rejects duplicate school or candidate IDs; correct those IDs in the source file and retry. A rejected import leaves the existing recruiting save unchanged.

The main menu opens a bilingual recruiting dashboard. Training and recruiting share the date, coaching hours and team budget; the **Game saves** page exports or restores progress and imported data together. Start a game before exporting. Imports accept files up to 100 MiB (104,857,600 bytes). A larger export, including a pre-takeover download, warns that it is for archival use only in this version; keep your original browser progress. Keep the export private: it can contain athlete names and simulated recruiting decisions. To restore, choose a JSON exported from Game saves and confirm replacement; canceling keeps your current progress. Archives with duplicate embedded recruiting school or candidate IDs are rejected before replacement. An older invalid local save can still be exported for repair; the recruiting page reports the error instead of silently loading Demo. Live opponent AI is experimental. The original v0.3.0 code could hit Chromium’s storage quota when enabling it; the updated code compacts the save. Use the latest game files with the offline bundle. For now, use one game tab at a time to avoid stale recruiting state. See the [recruiting documentation](docs/RECRUITING.en.md) for the current scope and assumptions.

The dataset is a work in progress: the top 300 prospects in the 2028 class each have at least three usable NCAA events, including some estimates converted from meter-course results. Real 2029 names and marks remain incomplete and missing marks are not invented; the 2030 class uses real age-group swimmers, but their class years and game-generated ranks are estimates. The outside transfer pool may use real names, class years and times from rankings and rosters, but portal entries, offers and transfers are game simulations, not real events. Entry years are inferred from roster class and unusual eligibility may require verification. Marks retain their dates and verified relay lead-off markers; unverified relay legs are excluded. Budgets, scholarships and decisions are estimates. Data collection code and raw snapshots are not published here.

The bundle can contain more prospects than a live save uses. For high-school recruiting, autoplay and the live opponent AI use only recruits ranked 300 or better in each class. A larger source list does not expand that AI pool.

To test the JavaScript game rules locally, run `node --test tests/*.test.js` with Node.js installed. For an AI tester, ask it to clone the project, download the release bundle, serve the game locally, import the single ZIP, and report reproducible findings without changing the game rules.

**Public bug reports:** For a layout, keyboard or interaction problem, first try **Manual coaching → One-week match demo** in a fresh browser profile. It uses fictional data; Start autoplay may use the bundled 16-school data instead. Include the game version or short commit, language, browser and window size, keyboard or pointer, screen, short reproduction steps, expected and observed behavior, and whether the fictional demo reproduces the problem. A cropped screenshot of the fictional demo is optional. For a bug that only happens with a complete pack or an older save, say so without uploading the save, full diagnostic, or athlete-linked results.

## Play with AI — or coach the team yourself

Swim Dynasty can also be played with the help of an AI coding agent such as Claude Code or Codex.

1. Clone the repository using the instructions above.
2. Open the cloned project in your AI coding agent and provide a compatible season pack (or use the fictional demo).
3. Ask the agent to inspect the game mechanics and pursue a coaching objective using the existing simulation.

Example prompts:

- "Take charge of Stanford's women's team and explore a three-year strategy to win the NCAA championship."
- "Optimize weekly training and race lineups while keeping swimmer fatigue under control."
- "Compare sprint-focused and balanced training strategies using the same starting data."

The agent can inspect the source, experiment with training strategies, run available simulations, and explain its results. Ask it to keep the game rules unchanged and report assumptions or unsupported features. AI-assisted play currently uses an external coding agent, not a built-in AI integration; longer-term objectives may require features still on the roadmap.

Prefer to make the decisions yourself? Play directly in the browser and build your own swimming dynasty.

## License

The game code is licensed under [GNU AGPL v3.0](LICENSE). Offline data packs are distributed separately as release assets.

### Demo departures and signing conditions
Accepting an interim agreement or confirming dismissal ends the demo tenure and returns you home even before week one advances. The home page displays the departure reason and severance; choose a pack school for a separate autoplay run.
New time conditions accept English and Chinese individual SCY event names (e.g. 100 Free or 100 自由泳). Invalid events cost no trust. Existing terms remain literal and settled signings are unchanged.

### Training and offline help
- Taper edits apply for one week. Settlement restores the prior groups, pool and dryland plans. Older saves without a backup cannot recover an overwritten plan.
- Regular training uses a browser write lock. Refresh stale training tabs after changes, calendar advances, resets or imports elsewhere. Use a modern browser with Web Locks on localhost or HTTPS.
- Recruiting, skills and playtesting guides are available offline. After editing Markdown, maintainers run `node tools/build-help.cjs` with markdown-it 15.2.1 and verify with `--check`. Players need no dependencies.
