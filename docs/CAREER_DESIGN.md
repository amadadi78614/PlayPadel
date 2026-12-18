# PlayPadel Career: Road to World No. 1 (design only)

Companion to GAME_DESIGN_BLUEPRINT.md (Directive V9.0). Status: future design. **Not implemented during core gameplay remediation**; build only after the Gate 9 core-gameplay acceptance.
Prepared 18 December 2026.

No supplied reference structure was attached to the request, so every real-world rule below was checked against official FIP pages and rulebooks, with the source and confidence noted in section 9. All numbers live in season configuration files, never in code.

---

## 1. Principles

1. **Many pathways, no forced ladder.** A player can stay a social Americano regular, a club-ladder champion, a franchise star, a junior prospect or a touring pro. Each pathway is complete and rewarding on its own; moving up is optional.
2. **Two ledgers that never mix.**
   - *Sporting record:* ranking points, results, titles, head-to-heads. Earned only by match results under the competition's rules.
   - *Game progression:* XP, attribute points, cosmetics, virtual money. Never converts into ranking points, seeding or entry.
3. **Configurable reality.** Points tables, counting rules, draw sizes, scoring formats and calendars are data per season and per competition, so rule changes need no code change.
4. **Original branding by default.** Official names (FIP, Premier Padel, CUPRA FIP Tour, World Cup) and real professional players are used only with a licence. Otherwise original names and fictional professionals mirror the real structure. Lowveld Padel's own names are used with the owner's permission; real league players keep their names only with their consent, as now.
5. **Classic only.** Career is authentic padel: no fantasy powers (Legends stays separate, with its own rankings and save data).
6. **Short sessions work.** Every career action fits a 5–10 minute session; an accelerated season mode exists for casual players.

---

## 2. Pathway map

| Tier | Pathway | Real-world model (verified, section 9) | In-game competition (original name, editable) | Typical format |
|---|---|---|---|---|
| 1 | Social | Americano / Mexicano sessions | Friday Social, Mexicano Night | 16–24 short timed matches, rotating partners (Americano) or results-paired (Mexicano) |
| 2 | Club ladder | club challenge ladders | Lowveld Club Ladder | challenge anyone up to 3 places above; LP Rating (Elo) |
| 3 | Local tournaments | club opens by level | Lowveld Open (P3 / P2 / P1 divisions) | groups + knockout |
| 4 | Franchise | Lowveld Padel Franchise League (LPFL): auction / draft, 6 franchises; Ladies Franchise League 6 × 10 players | LPFL (licensed from Lowveld Padel) | drafted squads, matchday rubbers |
| 5 | Junior | FIP Promises: U12, U14, U16, U18, continental circuits, continental finals | Next Gen Circuit (Africa), Next Gen Finals | 16–32 pair draws; age by calendar year |
| 6 | Provincial | provincial federation events | Mpumalanga Championships | |
| 7 | National | South African national circuit (SAPA has tiers including "Super Gold") | SA National Circuit: Bronze / Silver / Gold / Super Gold | national ranking |
| 8 | International amateur | FIP Beyond (amateur, age categories) | World Amateur Series | |
| 9 | Pro feeder | CUPRA FIP Tour: Platinum / Gold / Silver / Bronze | Pro Challenger Tour: Platinum / Gold / Silver / Bronze | 16/32 main draw + qualifying |
| 10 | Elite | Premier Padel P1 / P2 | World Padel Circuit 1000 / 600 | 32 main draw + qualifying |
| 11 | Majors | Premier Padel Majors (4 a season) | Grand Opens (4) | |
| 12 | Season Finals | Premier Padel Finals: 8 pairs per draw | Circuit Finals | 8 pairs |
| 13 | National team | FIP World Cup / World Championships for National Teams: 16 men's and 16 women's teams; continental qualifiers | Nations Cup, Nations Qualifiers | team ties |
| 14 | World championships | as above (absolute and junior) | World Nations Championship | |
| 15 | World No. 1 | FIP ranking | Circuit Ranking No. 1 | rolling ranking |
| 16 | Legacy | — | Hall of Fame, trophy cabinet, records | |

---

## 3. Ranking system (configurable per season)

Default "realistic" profile, modelled on the 2026 FIP structure:

| Setting | Default | Source status |
|---|---|---|
| Ranking = sum of best N results, zero-point results included | N = 22 | verified (FIP rulebook, 2026 guides) |
| Validity | 52 weeks from the Monday after the event | verified |
| Two events in one week | only the better result counts | verified (FIP Tour rulebook) |
| Entry and seeding | combined ranking of the pair; ties → higher-ranked player, then draw | verified (FIP Tour rulebook) |
| Season race | separate calendar-year race for Finals qualification | verified (2026 guides) |
| Junior ranking | best 9 results; on moving up a category, 10% of points carry (U12→U14, U14→U16, U16→U18), 5% from U18 into the senior ranking | verified (FIP Promises 2026 regulations) |
| Junior ages | by calendar year: U12 = does not turn 13 that year, etc. | verified (FIP FAQ) |
| Minimum pro age | 14 on wild card only (limited), 15+ unlimited | verified (FIP Tour rulebook 2025) |
| Deuce format | Advantage, Star Point or Golden Point per competition (Star Point default for pro and junior circuits) | verified (FIP, 2026) |

Default points tables (from the FIP Tour rulebook; **verify against the current season rulebook before shipping**):

| Category | W | F | SF | QF | R16 | R32 | R64 |
|---|---|---|---|---|---|---|---|
| Major / Grand Open | 2000 | 1200 | 720 | 360 | 180 | 90 | 35 |
| Season Finals | 1500 (winner) | | | | | | |
| 1000 tier (P1-like) | 1000 | 600 | 360 | 180 | 90 | 45 | 22 |
| 600 tier (P2-like) | 600 | 360 | 180 | 90 | 45 | 22 | 5 |
| Platinum | 300 | 180 | 90 | 50 | 25 | 14 | 3 |
| Gold | 150 | 90 | 50 | 25 | 14 | 8 | 2 |
| Silver | 80 | 45 | 25 | 14 | 8 | 5 | 1 |
| Bronze | 40 | 22 | 14 | 8 | 5 | 3 | — |

Qualifying bonuses exist but could not be read reliably; they stay configurable and empty until confirmed.

**Point defence.** Each week the game shows "points dropping off this week" and what result keeps them, so the defence pressure is visible and planned around.

Local and national tiers use their own smaller tables (configurable), e.g. Lowveld Open divisions 100/60/36/18, SA National Super Gold 250/150/90/45.

---

## 4. Season and calendar

| Mode | Length | What you play | What the game simulates |
|---|---|---|---|
| **Quick season** (default for casual players) | 8–12 events, about 1–2 hours of play in total | one key match per event (your round, then "simulate to your next match" optional) | other rounds and other pairs' results with the shared scoring engine |
| **Full season** | the configured calendar (realistic: 4 Majors, 10 × 1000, 9–11 × 600, Finals, plus feeder events) | every round you choose to play | the rest of the field |

The calendar is a list of weeks with events; the player chooses entries (subject to ranking cut-offs, wild cards and fatigue). Missing an event costs nothing but the chance; points expire on schedule.

---

## 5. Career systems

| System | Design | Guardrail |
|---|---|---|
| Junior career | start at 11–17 in the Next Gen Circuit; school-term calendar; coach on court only in U16/U18 (as in FIP rules) | age rules from config |
| Adult amateur | social → club ladder → local opens → franchise → provincial/national | each tier has its own titles and Hall of Fame |
| Professional | qualifying → Challenger → 600/1000 → Grand Opens → Finals | entry by combined ranking; wild cards limited |
| Dynamic AI careers | every AI player has an age curve, attributes, preferred side (drive/revés), partner history and a simulated season; rankings move without you | AI only uses the same rules and simulator |
| Partnerships | choose or change partners between events; partner availability depends on their ranking and contract | at most one change per 4 weeks for AI stability |
| Partner chemistry | 0–100, grows with matches and wins together, side compatibility (drive + revés) and style mix; small effect (±3% on positioning and partner decisions), shown openly | never affects physics or the human's own shot execution |
| Rivalries | auto-created from repeated close or decisive meetings; shown on the match intro | cosmetic + story only |
| Coaching | hire a coach (virtual money) for one discipline; unlocks Academy drills and small training gains | attribute caps unchanged |
| Training | Academy drills convert practice into attribute points | diminishing returns, weekly limit |
| Fatigue | per-week load from matches played; high fatigue lowers top speed by up to 5% and raises error rate slightly; rest restores | visible meter; never decides a point on its own |
| Virtual prize money | fictional currency proportional to tier; buys coaching, travel, cosmetics | never ranking, never real money |
| Sponsorship | fictional sponsors offer contracts for results and visibility; real sponsors (Astron Energy etc.) only with signed agreements | no pop-ups during play |
| Franchise drafts | LPFL-style auction or snake draft with budgets, captains, rivalry and family constraints (mirrors the owner's existing draft tools) | Lowveld branding with permission |
| National representation | selection by national ranking + form; Nations Qualifiers → Nations Championship (16 teams, as in the FIP World Cup format) | |
| Records and trophy cabinet | every title, final, head-to-head, longest rally, weeks at No. 1 | only verified match results |
| Retirement | player chooses to retire from 30+; AI retire by age curve | career saved, never deleted |
| Legacy | Hall of Fame points from titles and weeks at No. 1; a retired player can become a coach or captain for a new career | separate from ranking |

---

## 6. Lowveld Padel ecosystem in the South African pathway

| Lowveld element (existing) | Role in Career |
|---|---|
| Lowveld Padel league and LP Rating (Elo) on lowveldpadel.co.za | club-tier rating and ladder |
| LPFL Men's Franchise League (auction / draft, 6 franchises) and Ladies Franchise League (6 × 10 players) | franchise tier; draft night as a career event |
| LP Legacy League (48 players, 6 franchises) | veterans' franchise option |
| Hall of Fame, Dynasty Tracker, Rivalries (website) | mirrored in game legacy screens; optional link-out |
| Road to 360 Super Cup | regional showpiece event in the calendar |
| Player Pathway Prospectus (dual pathway to a senior super cup and junior international events) | template for the junior and adult branches |
| Real players' names | used only with each player's permission (current policy); otherwise generated names |

Route example: Friday Social → Lowveld Club Ladder → Lowveld Open → LPFL draft → Mpumalanga Championships → SA National Circuit → Challenger Tour → World Padel Circuit 600 → … → Circuit No. 1.

---

## 7. Data model (for implementation later)

- `seasons/<year>.json`: calendar weeks, competitions, tier, draw size, qualifying size, scoring format (advantage / star / golden, tie-break rules), points table id.
- `points/<table>.json`: per-round points and bonuses.
- `rules/<profile>.json`: counting results N, validity weeks, same-week rule, junior carry-over percentages, age rules, wild-card limits.
- `players/`: generated and licensed player records (attributes, age, side, style, chemistry links).
- Save data: `career.sporting` (results, ranking history) and `career.progression` (XP, money, cosmetics) stored separately, versioned, with migrations. Existing career saves migrate into the progression ledger without loss (invariant 26).

---

## 8. Implementation order (after Gate 9)

1. Config loader + ranking engine (unit tests against hand-computed examples, including point defence and same-week rule).
2. Quick season with one tier (Lowveld Open) and simulated field.
3. Club ladder + social formats (Americano, Mexicano).
4. Junior and pro feeder tiers; partner choice and chemistry.
5. Elite tiers, Finals race, national team.
6. Legacy, Hall of Fame, retirement.

Acceptance: ranking engine matches hand-calculated examples exactly; a quick season fits in 2 hours of play; no career action blocks progress (invariant 29); old saves load.

Risks: scope (mitigated by quick season first); licensing (original names by default); balance of simulated AI careers (validated with 1,000-season simulations).

---

## 9. Verification log

| Fact | Status | Source |
|---|---|---|
| Ranking = best 22 results incl. zeros (Premier Padel, CUPRA FIP Tour, FIP events); 52 weeks from the Monday after the event | verified | FIP CUPRA FIP Tour rulebook (padelfip.com); 2026 explainers |
| Points defended on a 52-week cycle; separate 2026 Race | verified | FIP quote via 2026 guides |
| Premier Padel tiers: Major, P1, P2, Finals; 2026 season: 4 Majors, 10 P1, 9–11 P2, Finals | verified, counts differ by source | Wikipedia "Premier Padel 2026"; Red Bull guide |
| Points Major 2000/1200/720/360…, P1 1000/600/360/180…, P2 600/360/180/90…, Finals 1500 | verified from 2025 rulebook text extraction; 2026 to be rechecked | FIP Tour rulebook 2025; StudyPadel 2026 |
| CUPRA FIP Tour Platinum/Gold/Silver/Bronze points and draw sizes (Platinum 28 main / 32 qualifying; others 32 or 16) | verified (2025 rulebook) | FIP Tour rulebook |
| Finals: 8 pairs per draw, knockout incl. third-place match, December, Barcelona | verified | StudyPadel 2026 |
| Star Point approved 28 Nov 2025, used from 2026 in Premier Padel, CUPRA FIP Tour, FIP Promises, FIP Beyond | verified | padelfip.com |
| Junior categories U12/U14/U16/U18, calendar-year ages; continental circuits from 2026; best 9 results; 10%/5% carry-over | verified | padelfip.com (FAQ, Promises regulations) |
| Coaches on court only U16/U18 | verified | padelfip.com FAQ |
| National teams: 16 men's + 16 women's teams; 9 from previous championship + host, rest via continental qualifiers (2026 World Cup, Doha) | verified | padelfip.com |
| South Africa: Premier Padel event in Pretoria, 26 Jul–2 Aug 2026, with SAPA support; reported as P2 by some sources and P1 by others | conflicting tier | eNCA, Bizcommunity, EWN, Citizen |
| SAPA amateur circuit includes a "Super Gold" tier | verified (one source) | IOL |
| Qualifying bonus values, protected ranking details | not verified | rulebook text not readable |

Do not ship any real-world number without re-checking the season's official rulebook.
