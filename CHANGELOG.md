# Changelog

This changelog covers the Red October fork only and follows the format of [Keep a Changelog](https://keepachangelog.com). The game has no numbered releases yet, so entries are grouped by date, newest first, and the history of the original game is in [docs/upstream/social-democracy-changes.txt](docs/upstream/social-democracy-changes.txt).

## 2026-12-10: code review fixes

### Fixed

- CI: the playtest and bot steps piped `playtest.js` into `tail` under GitHub's default shell, which has no `pipefail`, so a STRICT failure could never fail the run. Those steps now run with `shell: bash`. CI installs with `npm ci`, so it uses the engine commit pinned in the lockfile.
- `npm test` (`tools/test/ci.sh`) now runs the same bots as CI (`opposition`, `persuader` and `sr_peasant` were missing), and the balance report has a `persuader` row.
- Every playtest game is seeded: without `SEED` a base seed is drawn and printed, so any game, a failing CI game too, can be replayed. `balance_report.js` takes a seed (default 1), so the same build gives the same report. The fuzz test's generator is now exact 32-bit arithmetic.
- The playtester's text-leak check also reads the titles and subtitles of the cards in the hand and the pinned cards.
- Bots carried out every deck-card measure the cautious way, because their fallback looked only for "as written" (the Cabinet's wording). They now carry measures out in full too, as the strategies intended.
- The browser no longer changes the game state when it draws the panels. The sidebar used to recompute factions, dissent and polls on the live state after every choice; the headless tests never did that. It now computes them on a copy.
- Removed the Mods button, which opened a scene that does not exist. Fixed a crash in `updateAudio` with no track playing.
- Your strength against the Bolsheviks no longer counts your alliance with them, or the arms they lent you. `display()` publishes `strength_bol`, and the Bolshevik-only force options (Shut down Pravda, three Cabinet laws) use it. The sidebar and `play_cli.js` show it, and the threshold is `RO.STRIKE_AT` instead of a repeated 18.
- The Soviet Affairs measures lose their force option. It needed `bol_regime = 0`, and the deck exists only under the Bolsheviks, so it could never be shown. `lawvariants.py` also reads fractional changes when it decides which camps a law angers.
- Kornilov: a Left SR player, still a faction of the SR party, can no longer "form a government without the Kadets".
- The Ufa delegation that leaves the SRs takes its current with it for good (`bund_gone`). The Left SR October 1918 congress no longer brings back a current that has gone.
- Parliament seats can no longer exceed the size of the body when the shares add up to more than 100. A relations base set to 0 is kept instead of being replaced by the default.
- Removed dead code: `return.scene.dry`, `cancel_advisor_action.scene.dry`, `last_cabinet_action`, the unused `deck_size` and `stockholm_ok` checks, two no-op lines, and the unused `d3-linegraph.js`. The saved playtest workflow takes `{round, root}` and requires the round.

### Balance

These change the numbers in the balance and fuzz reports, which are not regenerated here:
- The bots now carry deck measures out in full instead of cautiously.
- The opposition's grievance clock now restarts when complaints creep up by small steps, not only on a jump of half a point in one month, so slowly growing complaints fade less.
- Bolshevik force options and odds no longer count a Bolshevik alliance.
- Left SRs lose one Kornilov option.
- The balance report is now seeded.

## 2026-12-10: reproducible builds

### Fixed

- The build wrote the scenes into `out/game.json` in the order their files finished loading. That order followed file sizes and changed from one build to the next, even with no change to the source. The engine draws cards and resolves go-to in this order, so a seeded game (`SEED=n`) could play out differently on two builds of the same source, and balance comparisons had to sort the scenes by hand. `npm run build`, `npm test` and CI now build with `tools/build/make_html.js`, which sorts the source files by path before running dendrynexus's `make-html`. Repeated builds now produce byte-identical `out/game.json` and `out/html/core.js`, and padding a scene file to change its size leaves the scene order unchanged. Seeded playtests now give identical results on every build: 100 games each of Menshevik cautious, `socializer` and `lsr_coalition` with `SEED=4242` matched exactly over two builds, where three unsorted builds gave three different results. Seeded figures measured on earlier builds used a different scene order, so they will not match exactly. No game rules changed.

## 2026-10-16: the Menshevik road through Komuch

### Changed

- The Whites March on Moscow: a Menshevik party that sat in Komuch can no longer undo its help to the Whites by mobilising. Komuch's army was never the party's to call home, so its White aid stays, and the Bolsheviks put its volunteers at the front only if they trust it: a chance of (relations with the Bolsheviks − 5) / 40, between 10% and 90%, shown on the page. Untrusted volunteers are kept in the rear (1.5 Red Army units, no fall in the front). The SR road (calling the People's Army home) is unchanged.

### Balance

The White-front lever of 2026-10-15 had taken the Menshevik `whiteaid` strategy from 61% White losses to none, because mobilising took back all of its Komuch aid. Measured with 300 games a row: `whiteaid` White losses 0% to 27–32% over three seeds (its wins unchanged at 11%); `sr_komuch` unchanged (52%); Menshevik cautious White losses 4% to 6%; every other row within noise. The balance and fuzz reports are regenerated.

## 2026-10-15: round 3 balance, combined

The five balance changes of the day (White front, party economy, state economy and difficulty, card variety, ending gates) measured together against the build before them (aca1081), 300 games a row, `SEED=4242`, natural scene order: every bot's win rate is within 5 points (`lsr_coalition` 49% to 54%, `vikzhelist` 31% to 35%, `socializer` 46% to 50%, `sr_peasant` 31% to 34%, `lsr_villages` 31% to 28%, the rest within 3). White losses: `sr_komuch` 65% to 52%, SR cautious 27% to 15%, Menshevik cautious 7% to 4%, `whiteaid` 61% to 0%. Fuzz (5,000 games): SR White losses 25% to 9%; wins by difficulty (Easy / Normal / Hard) Mensheviks 15/9/4% (was 15/10/7), SRs 29/22/10% (was 22/28/14), Left SRs 14/14/9% (was 14/13/12). The balance and fuzz reports are regenerated.

## 2026-10-15: ending gates

Playtest round 3: B6, B7, C1, C2 and the rest of M3.

The rolls and thresholds that decide the Left SR, Menshevik and peasant endings are now shown, and the option effects that were hidden are stated. Measured with seeded bot runs (1,000 games a row, same seed before and after).

### Added

- The Left SR coalition's two rolls are shown before they are made: the chance that Lenin lets the commissars stay is on the Brest-Litovsk "Stay in the government" option, and the January 1919 squeeze now shows its chance, and what it rises with, before "Continue" rolls it. Both are rounded down, as the force odds are.
- A Left SR card, **Joint Measures** (April to December 1918, while in the government): collect the grain levy through the village soviets with the Food Commissariat, or defend the elected soviets and the coalition in Znamya Truda. Each measure (at most two) adds 5 points to the chance of surviving the squeeze, so a player who plays for the coalition can improve the roll. The `lsr_coalition` bot plays it.
- Under the Bolsheviks the Bolshevik relations bar has a red tick at what the party's way to a win needs: 43 for the Mensheviks (the 1919 programme and the free-soviets demand of December 1920), 33 and 35 for the SRs, 38 for the Left SRs (the 1921 bargain), with a line saying that goodwill fades by itself. `play_cli.js` prints the same.
- The Eighth Congress page gives the demand's conditions with the current numbers (relations 43, soviet democracy 45, the programme), and "Demand free soviet elections now" says whether it will pass and what failure costs. "What Is to Be Done?" says what the programme can win and what it needs; the 1919 programme pages give the numbers that decided them.
- Peasant soviets are counted: the Peasant Congress card and Spiridonova say "organised 3 of the 6" for the Left SRs (the 2 needed for the SRs), the card's options say what each organises, and "No Peasant Programme" gives the 2 soviets and relations of 33 it needed, with the party's own figures. The Left SR bargain of 1921 says which conditions are missing, with numbers, and "Stand by the sailors' programme" says that the party will be banned.
- Option effects stated in their subtitles: Kronstadt (all three, including the legality step and the members lost by backing the programme), "Expel Maisky" (the alliance with the SRs breaks unless relations stay at 70), Food Supply (requisition and the others), Defend the Revolution (all three; from October 1919 every play after the first wins back a step of legal standing, the way back from a ban), the Eighth Congress options. The strike fund (`treasury`) is left to the party-economy change.

### Fixed

- Land Committees, The Land Question and Chernov's land event are closed once the Cabinet has socialised the land, not only after a land decree.

### Balance

- `lsr_coalition` wins the Soviet Coalition ending 43% of the time (was 42%); `lsr_rising` and `lsr_villages` are unchanged. All figures here are pooled over three seeds of 1,000 games, on builds with the scenes sorted so that the compiler's file order does not change the seeded games.
- Closing the land cards after socialisation raises the `socializer` and `breaker` strategies, which socialise the land in their first turn, from 41% and 45% wins to 47% and 51%. They had spent about one and a half turns a game drafting a land law and passing the Land Question's committees law after the land was already socialised, and that law angered the generals: most of the gain is fewer generals' coups (13% to 11%, and 9% to 7%). The anger came from a law that did nothing, so it is not compensated; whether socialisation itself should anger the generals more is left as a balance decision. `sr_land`, `democrat`, `vikzhelist` and the Left SR bots are unchanged (none of them socialises the land through the Cabinet).
- Tried and dropped: giving Martov's and Sukhanov's relations actions their own three-month clock under the Bolsheviks. It did not raise the Menshevik soviet democracy ending (`democrat` 3.2% to 3.1%, `vikzhelist` 8.6% to 9.0%, two seeds of 1,000 games): the bots spent the extra turns on Martov. It raised `vikzhelist`'s all-socialist ending, 20% to 24%, and its exile, 10% to 13%.

## 2026-10-15

### Changed: the White front (playtest round 3, B1 and M15)

- A new event, **The Whites March on Moscow**, comes the first time the White front reaches 60 in 1919 (January to September, under the Bolsheviks). Its text follows the date: Kolchak at Perm, Kolchak's spring offensive on the Volga, Yudenich before Petrograd, Denikin's Moscow Directive and Mamontov's raid. "Mobilise our members against the Whites" adds 6 to the Red Army and takes 3 off the front at once; a party still at war with the Bolsheviks also calls its army home (White aid falls by 3.5, what joining Komuch and raising the People's Army gave, and the armed struggle ends). It costs members, and the Right Defencists are angry. The other choices are to stay neutral or to bargain for the prisoners. Denikin at Orel (October 1919) is unchanged.
- The White ending now waits until the player has seen that event or Denikin at Orel, so the last lever is always offered before the game is lost. The ending is checked again after each event, so a choice that leaves the front at 72 or more still loses at once. The white_aid factor of 8 and the White pressure by date are unchanged: the Komuch road stays dangerous.
- The Menshevik exile warning now says that standing with the Red Army helps, and that Denikin's offensive is the moment to prove it, since only Denikin's choice restores legality.
- Measured with 300 seeded games a row (SEED 7000), before and after: `sr_komuch` White losses 69% to 49%; SR cautious 27% to 18% (Easy 27% to 18%); Menshevik cautious 7% to 4%; `whiteaid` 61% to 0% (its losses all fell in October 1919, a point or two over the line, so any Red Army choice saves it; it is now exiled instead). The other bots are within noise (checked again on a second seed). A seeded fuzz (5,000 games, seed 4242): SR White losses 26% to 10%, Menshevik 7% to 1%. Measured again on top of the party-economy, ending-gates and card-variety changes: `sr_komuch` 69% to 53%, SR cautious 24% to 18% (Easy 29% to 15%), Menshevik cautious 7% to 3%, `whiteaid` 61% to 0%, the other bots unchanged. The `sr_komuch` and `whiteaid` bots take the new event's Mobilise option but still stay neutral at Denikin.

The fixes from the third playtest round (`docs/reports/playtest-round-3.md`) that do not touch the balance, checked by playing every balance row 300 times with the same seeds before and after (all within noise). The Denikin timing (M15) and war weariness in a republic at peace (M16) wait for bot measurements, and so does the other half of M3: closing Land Committees, Agricultural Policy and Chernov's land event once the Cabinet has socialised the land raised the `socializer` and `breaker` strategies from 36% and 40% wins to 47% and 51%, so it was left out.

### Changed (party economy: round 3 B3, B4, B11)

Measured with the 21 balance rows and `persuader`, 300 games each with `SEED=5000`, before and after; every win rate moved by less than 3 points except `sr_peasant` (31% to 26%) and `lsr_coalition` (52% to 47%). Those two shifts came from the order in which the compiler writes the scenes, not from the change: with the scenes sorted in both builds, 20 of the 22 rows are identical and the other two move by under a point. The resources the bots hold at the end fell from 60–86 to 20–32, and from 45 to 20 in the fuzz mean.

- A persecuted party loses a share of its members every month, to arrests, conscription and fear: 1% when tolerated, 2.5% when expelled, 5% when banned, and the repression drain is `repression / 15` (was `/ 25`). A banned party used to end the game with 40–50% of its membership limit; it now ends with about a tenth, and a party banned from 1918 reaches the exile floor (an immediate ending) in 1921. Exile and the historical endings come about as often as before (Menshevik exile 68% to 70% at 1,000 games), but earlier.
- Money that sits idle loses its value: 7% a month of the stock above 15. The Party Treasury card, which already said so, now names the monthly loss.
- The advisors' recruiting drives (Broido's Party Secretary, Zenzinov's Party Machine, Proshian's Telegraph Lines) are unavailable while the party is at 90% of its membership limit or more.
- The special dues appeal costs one member in twenty (it cost 2,000, scaled, which was nothing at the limit), so it is a trade against ordinary dues and no longer always better.

### Added

- The White front bar has a tick at 72, where the Whites take Moscow and the game is lost, and new words to match (advancing from 55, near Moscow from 65); from 60 the sidebar warns that the Whites are close. The nine options that add foreign aid to the Whites say "(raises the White front)", and so does Volsky's card.
- `play_cli.js` prints what the browser shows: the advisors' cooldown line, the partner's name, the legal status in the game's words (tolerated, expelled), the deck subtitles, "projected" on the support line, the White front against its 72, and the opposition camps with a one-line key to hostility and strength. Testers had reported each of these as hidden.

### Fixed

- A current that "left the party in a body" kept acting inside it: it was still offered on the Party Line, Reshuffle the Leadership and Party Unity, still wrote letters to the newspapers and still gained strength from advisors. A walk-out now removes the current for good, never takes the main line, and cannot take the same current twice. "October Was Historically Necessary" no longer says the Right Defencists leave before the vote.
- Constituent Assembly options were offered after the Assembly had sat or been dispersed (the Peasant Meeting, the Party Press, Nationalities, the Cabinet's "Leave the land to the Assembly").
- After a May 1917 split, Left SR events spoke as if the party were still inside the SRs (the First Congress of Soviets, the Democratic Conference, "Stay on the SR lists" at the Assembly election).
- The Red Terror said the Left SRs "were crushed in July" even when they had called the rising off; "The Last Party Congress" put Left SR members in the government when they were not.
- After the land decree the Cabinet still read "Land: wait for the Assembly"; it now says the decree is in force.
- The Assembly dispersal gives the Bolsheviks' and Left SRs' real share of the seats, not "about a third".
- The Left SR "Split" card came back after "Plan to split" or "Stay", stacking its effects.
- A lent advisor's pinned card named the home party's currents (Chernov showed "the Right SRs" to a Left SR); those cards now speak of the party's left wing, right wing and main line. The advisor cooldown reads "One month", not "1 months" or "0.5 months". Sukhanov's and Proshian's intelligence is marked as being for the Vikzhel talks of November 1917. Proshian leaves the council at his death in December 1918.
- Text: Axelrod was the SRs' "best-known name abroad"; Left SR voters "had decided that they are an SR"; the Cheka arrested strikers before it existed; "Relations with Other Parties" used 1917 text in 1921; Famine Relief was offered after the Pomgol was broken up; every win by force printed "Rech was closed", and later options still offered to close it; the Party Line offered the Menshevik alliance with the liberals under the Bolsheviks; stray spaces before full stops; "the Mensheviks's support"; Party Dues said "few members are left" at 89,000 members (it now says what the dues bring in); the 1919 pogroms in a 1917 card; "A Second Bolshevik Attempt" on the third; the struggling republic blamed the ruble when only bread had failed; the "first coalition in Russian history"; Chernov's resignation accepted before the choice; the exile warning's "if the war ended now"; the Motion to Expel's date; Georgia's hindsight in June 1918; "(The front: the front is wavering.)"; Abramovich following Dan into exile; the "248 delegates"; the static Left SR epilogue; the Factory Representatives' backwards sentence; the SR election intro after the Right SRs left.
- "Have the workers' militia clear the hall" needs a militia; "Build a militia" (which adds none) is now "Put the city militia under the dumas and the soviets".
- The spring 1918 elections no longer give the opposition all 30 provincial capitals in almost every game. The count above 19 grows more slowly; the 10 and 19 that the rules test are unchanged.
- Chances to break a camp by force are shown rounded down, so a camp shown at 45% is never left alone as "under 45%".
- "One Party: The SRs never split" is no longer earned after a current walked out.

### Changed: card variety (playtest round 3, B2)

- Thirteen of the most repeated cards now read differently in each period: 1917, the first half of 1918, the Civil War, and 1921, under the Bolsheviks or the Republic, and by party where it matters. The cards are the Party Press, Party Unity, the Party Line, Reshuffle the Leadership, the Workers' Meeting, the Peasant and Soldier Meeting, the Soviet Election Campaign, the Ministry of Labour, Money and the Market, Union Independence, Factory Representatives, Cooperatives, and Prisoners and the Cheka. The new text draws on each period's newspapers (Novy Luch, Vsegda Vpered, Sotsialistichesky Vestnik), congresses, strikes, decrees and arrests. Option effects are unchanged. In cautious play, repeated cards that show the same text fell from 41-50% of plays to 23-26%; the share of draws that repeat a card already seen is unchanged (55-70%), since every eligible card has been seen by 1920.
- The Party Press, Party Unity and the Workers' Meeting come back after six months instead of three, four and three. The Peasant and Soldier Meeting keeps its three months: at six, `lsr_villages` won 14% of games instead of 9%. All 21 balance rows stay within 3 points, measured with 300 games a row and the same seeds before and after, with the scenes sorted so that only the change differs. `lsr_coalition` and `lsr_villages` gain 3 points at 1,000 games.

### Changed: state economy and difficulty (playtest round 3, B5, B8, B9)

The state economy and the difficulty settings, from the third playtest round (B5, B8, B9). Measured with the same seeds before and after: every Normal row of the balance report stays within 3 points (300 games a row), and in a 5,000-game fuzz run the win rates on Easy, Normal and Hard went from 12/9/6% to 16/9/3% for the Mensheviks, 24/21/14% to 30/21/11% for the SRs and 14/13/10% to 15/13/8% for the Left SRs. The share of games in which the ruble touches 5 or less fell from 78% to 0%.

- Under War Communism the ruble no longer falls 1.5 a month to the floor and stays there for a year: it loses 7% a month of its distance above 6, so it settles near 6 to 10 and the cards that raise it still count. Bread under the Bolsheviks loses 4% a month of its distance above 8, instead of a flat 0.4.
- A republic at peace sheds war weariness (−0.3 a month); it used to gain 0.2 a month for ever, with no war to be weary of.
- Difficulty now matters after 1918. On Hard bread and the ruble are worn down 15% faster by the war and by War Communism, goodwill between the parties fades at 7% a month of the gap (6% on Normal), and soviet democracy declines 5% faster under the Bolsheviks; Easy is the reverse (×0.85, 5%, ×0.95). The difficulty page says so.

## 2026-10-14

### Added

- Tracked achievements. The Achievements page (from the start menu or the end of a game) shows all 36, earned or not, with progress counts and the ones new in this game marked; they are kept in the browser across games, and a notice appears when one is earned. New: one for each of the 12 endings, a win with each party (The Minority Prevails, Land and Liberty, The Third Revolution), Clean Hands (win without force), Against the Current (win on Hard), Shared Power (reach a coalition), To the Bitter End, and two that count across games, Three Roads and Every Road. The list lives in `RO.ACHIEVEMENTS`, and the fuzz report now shows how often each is earned.
- Advisor cards say exactly what each action does: the support, stats, relations, party currents and hidden effects, on the card, on the action and in the council. The text is written by `gen_advisors.py` from the effect code, so it cannot drift from the rules, and an advisor lent to another party speaks of that party's currents and allies.

### Changed

- Relations with the other parties fade more slowly: goodwill above a party's base now drifts back at 6% of the gap a month (was 8%), so an alliance needs tending a little less often. Quarrels heal at the old pace. (A first version, which also let formal alliances rest above the level that holds them, made the scripted strategies win up to twice as often, and was dropped.)

### Fixed

A code review of the whole game found these; each was checked against the code and fixed.

- Starting a second game from the menu, without reloading the page, carried the first game over: every one-off event (February, the July Days, Kornilov, October, Brest-Litovsk...) was skipped as already seen, the cards in hand stayed, and the run's record (the recap chart, the laws, the parliaments) mixed the two games. A new game now starts from a clean slate, keeping only the achievements.
- The Left SRs lost their place inside the SR party on the first turn: the coalition level they start at eroded at once, because relations of 55 are below what holds a coalition between separate parties. The bond now lasts until the split, as intended.
- An advisor lent at the coalition level never went home when the coalition fell: Chernov could stay on a Menshevik council after the bloc broke over Komuch. A lent advisor now returns to their party when the coalition ends.
- The Soviet Coalition ending could be reached by a Left SR party already expelled from the soviets. It now needs the party to be legal or tolerated.
- Left SR players saw empty or cut-off paragraphs in the Kornilov and White endings, the Democratic Conference, the Constituent Assembly election, Kolchak's coup, Wrangel's evacuation and the Party Line card. Each now has a Left SR text.
- The sidebar arrows compared the first turn of a new game with the last game.
- The Opposition panel read "Chance to break it by force:45%".
- The "Achievements in this playthrough" page could show the achievements of the previous game played in the same session.

### Balance

Slower-fading goodwill, and the Left SR fix, made three scripted strategies win clearly more often (in seeded test runs: the Vikzhel strategy 24% to 41%, the Left SR coalition 53% to 67%, the Left SR villages 29% to 41%). The gates that relations decide are raised to match, so casual play keeps the gentler drift and the strategies are back near their old rates (28%, 52% and 29%):

- The Vikzhel deal needs a score of 70 (was 68).
- The Menshevik 1919 programme and the demand for free soviets at the Eighth Congress need relations with the Bolsheviks of 43 (was 40).
- The Left SR commissars' chances of staying in the government after Brest-Litovsk, and of surviving the 1919 squeeze, are computed from relations 4 and 8 points lower.
- The Left SRs' bond with the SR party, before the split, no longer counts as a bloc: a faction inside a party shares no presidium with it.

### Changed (code)

- The two sidebars are drawn once a click, instead of once for every scene the engine passes through (two or three a turn).
- The council's reserve is shuffled only when there is a seat to fill.
- `gen_advisors.py` stops with a clear message, instead of a KeyError or a silent gap, if an advisor's effect cannot be described.
- Removed unused qualities (`dues`, `rel_men`, `historical_mode`), an implicit global in the turn loop and in `game.js`, and a stat computed twice in `RO.display`; corrected the comment on phased-in laws (they carry two fifths of the anger, not a fifth).

## 2026-10-11

### Added

- A full [game description](docs/game-description.md): the setting, the three parties, every system, every event, card and advisor, and every ending.
- Contributor documentation: [CONTRIBUTING.md](CONTRIBUTING.md), [docs/architecture.md](docs/architecture.md), [docs/testing.md](docs/testing.md), a [documentation index](docs/README.md), [CREDITS.md](CREDITS.md) and this changelog.
- GitHub issue templates (bug report, idea or history note), a pull request checklist and an `.editorconfig`.
- npm scripts for every common task: `build`, `test`, `test:model`, `playtest`, `play`, `fuzz`, `balance`, `generate`, `serve`.
- Project notes for contributors who work on the game with Claude, in `CLAUDE.md`.

### Changed

- The repository is reorganised. The rules model moved from `tools/model.js` to `source/model.js`, beside the scenes it drives. The tools are grouped by purpose in `tools/build/`, `tools/assets/` and `tools/test/`. Reports moved to `docs/reports/`, the art credits to `docs/credits/`, and the original game's changelog to `docs/upstream/`.

### Fixed

- Kuzma Gvozdev and Boris Batursky could never join the council: no event made them available. Both now start with the Mensheviks, as members of the 1917 Soviet leadership.
- Pavel Axelrod arrived only at the Unity Congress, whose own text says he had just left Russia, and so could advise for a single turn. He now arrives with Martov in May 1917, on the same train, and leaves for Stockholm in October.
- Bringing the Assembly election forward "cautiously" charged 2 resources while saying 1. It now says 2: the campaign and the compensation.
- The arena tuning script (`tools/test/tune.js`) had stopped working when alliances were added.

## 2026-10-08

### Added

- Ufa State Conference event (September 1918). An SR party that backed Komuch chooses whether to join the Directory, keep Komuch apart, or wind down the armed struggle. Kolchak's coup follows from that choice, and Komuch's fate is told.
- Left SR route outside the government: in spring 1921, a party that avoided the July rising, stayed legal and kept Soviet democracy alive can trade peace in Tambov for free rural soviets. This unlocks a new Peasant Soviets ending and achievement.
- Party Treasury card for every party, for spending the money that builds up: cooperatives, organisers, press, strike fund, prisoners and famine relief, at 10 to 20 resources a choice.
- Mensheviks get a sidebar warning when the party would be driven abroad by the end of the game, plus a one-time event that explains the ways back.
- Fuzz testing (`tools/fuzz.js`) plays batches of games with random parties, difficulties, play styles and noise, and writes the fuzz report (now `docs/reports/fuzz-report.md`).
- Replayable playtests: a seed setting and noise setting for the playtester, a new `lsr_villages` bot for the Left SR peasant route, and new unit tests (advisors leaving, alliance reasons, the exile warning).

### Changed

- Endings are now reported as Won, Historical or Crushed. Exile counts as the historical ending it is.
- Soviet democracy is pulled towards 60 outside Bolshevik rule and starts at 70, so it measures the party's own work. The thresholds that test it moved with it.
- The game ends in December 1921 instead of turning the calendar to 1922.
- Advisors leave the council when they leave history (abroad, jailed or dead), and the Directory's SRs leave after Kolchak's coup.
- Opposition hostility fades and cools more slowly, so long-standing grievances still bite.
- Sending members to the Red Army now costs members.
- The Opposition tab and the Cabinet say why there is no opposition under the Bolsheviks. Members at the party's limit are marked.
- Peasant organisation is described in plain words rather than numbers.

### Fixed

- All 57 confirmed findings from the second playtest round (six testers, 92 reports) are fixed.
- Party-specific text now reads correctly for SR players: the June 1918 expulsion, six subtitles that named the SRs to SR players, the Cheka denunciation and Denikin.
- The October "stay in the hall" option is closed to Left SRs. Brest-Litovsk now decides for Left SRs before the vote, and a Bolshevik government that takes power in 1918 makes its own peace instead of the March page.
- Kadets no longer resign from a cabinet that has no Kadets in it. The Democratic Conference brings them back.
- The Assembly no longer proclaims a federal republic before the constitution decides, and the 18 January dispersal is told only when the Assembly never met.
- The Constituent Republic ending follows the constitution chosen and what the Bolsheviks actually did.
- The Left SR expulsion fires once its dates have come.
- Party dues come in every month (a quarter of a collection), so resources no longer sit at zero for a year.
- Stale and contradictory text is corrected across the game, including the war, the Assembly, the Whites, NEP dates, the Petrograd vote, Kronstadt and Georgia, seat counts, casualty figures and some names.
- "Neither side" is a plain declaration again, a current that walks out is named, alliances say why they cannot go further, and the Vikzhel score is explained.
- Advisor biographies no longer foretell events, and there is no Cancel after an advisor's action has already happened.
- The Left SRs' Assembly ballot choices are their own.
- The achievements page lists the Soviet Coalition, which it had left out.

## 2026-10-07

### Added

- An ending recap at the end of each game: a run chart drawn with d3, peak support, best election result, contested measures and the opposition's record. Each turn of a game is recorded so the recap can show it.
- Automated tests and continuous integration. Unit tests, playtests and scripted bots run on every push and pull request, and the site is only published when they all pass. A playtest matrix covers each party and difficulty.
- A balance report (now `docs/reports/balance.md`) that shows endings, losses, opposition moves and support for every party, difficulty and scripted strategy.
- A `?debug` option in the address bar that shows the hidden numbers in the sidebar, for playing by hand.
- A command-line player (now `tools/test/play_cli.js`) that plays the game one move at a time.
- Period art and music: 26 advisor portraits and 24 event pictures from 1917 to 1921, and four public-domain recordings, all credited in the game's Credits. Music plays as a shuffled playlist from the start of a game, and Options shows the track playing.
- A red star favicon, with PNG copies and an iPhone home-screen icon.
- A Finance setting in the Cabinet: the printing press, taxes on war profits, a Liberty Loan, or Allied credits. Two new cards, Paying for the Revolution and Money and the Market, cover the ruble.
- Opposition camps have a strength of their own, apart from their anger. A camp below 20 cannot act, acts more readily up to 50, and needs 40 to take up arms.
- Council choices show what each advisor offers. Calling an advisor in asks which council member gives up the seat, and replacing one asks who takes it.
- A saved playtest round workflow with ten Haiku testers, merge, check and report steps, and tools to fetch and place the art from Wikimedia Commons.

### Changed

- Phone layout: at 900 pixels and below, the side panels become drawers opened from a sticky top bar that shows the date, resources and members. Cards become rows with their subtitles visible, and choices and tabs are at least 44 pixels tall. The desktop layout is unchanged.
- Difficulty now changes the game, not just the resources. On Hard, the currents are harder to hold together, the camps anger faster and the generals are stronger. Easy is the reverse.
- Opposition camps wait longer between moves (6 months after a sanction, 9 after a revolt, 10 after a march) and move a little less readily, so an active government faces 5 to 9 moves in a whole game instead of 8 to 10.
- Opposition hostility fades slowly. A standing grievance angers less the longer it stands, and as the Kadets and generals cool, the Right loses strength with them.
- Breaking the Kadets also weakens the Right, and a failed strike against the Kadets costs less army discipline.
- Persecuted parties recruit less and banned parties almost nothing. War weariness eases after the Civil War, the special dues appeal costs members, and the cooperatives give bread and a little ruble.
- Event pictures are on by default. Players whose saved setting predates this are switched on once.
- Member counts are formatted with separators (1,158,000 rather than 1158,000).
- Scripted playtest bots only break a camp at 60% odds or better.

### Fixed

- Opposition bugs found in review: pending opposition events are dropped once the Bolsheviks hold power, the Break answer always makes the attempt and shows its odds, a failed attempt no longer repeats the same event, and a failed attempt cannot take resources below zero.
- Standing Cabinet policies only count against the party while it is in government.
- The Parliament tab shows an elected body only while it still sits, and includes the city soviets.
- The force option lists odds only for the camps a law angers, and the Bolsheviks no longer see it when there is no camp left to break.
- The game crashed on a first visit with no saved font size, which also skipped the rest of the setup. The font size now defaults to 1.1em.
- Dark mode and font size are kept across visits; they were lost on every reload.
- The credits image and music pages were never shown, and now are.
- The game could run on for months by chance at the end of 1921. It now always ends on time.
- Events from 1917 no longer fire under the Bolsheviks. The Left SRs only join the government if they vote for the coalition.
- The Party Press card no longer shows every party's paper when it is returned to the hand.
- Contested measures no longer repeat "by decree" or end with the same sentence.
- Vikzhel shows where the talks stand before you sign, and alliances that cannot go further are marked before you try.
- The Council stays visible (but unavailable) while it is locked, and advisors show what they offer.
- Dozens of contradictions in the text, such as seat counts, election dates and the length of the game, are corrected.
- The Soviet democracy ending now counts the party's programme whenever it was adopted. It had been unreachable.
- The Bundist advisor is Mikhail Liber, not Mark.
- The playtester plays Wait and See when its hand is empty during an advisor cooldown, as a player can.
- Effect blocks written in Dendry shorthand inside JavaScript now work, and the sidebar's Others line shows a seat count rather than a percentage.
- The title banner layout and the sidebar flash on the title page are fixed.

## 2026-10-06

### Added

- A new game, the Russian Revolution from 1917 to 1921, in place of the Weimar Germany setting. It starts in March 1917 and has about 50 events covering dual power, the October Revolution, the Constituent Assembly, the Civil War and NEP.
- Three playable parties: the Mensheviks, the Socialist Revolutionaries and the Left SRs. Each has its own advisors, party cards, events, endings and achievements. The Left SRs start as a faction inside the SR party and can split from it, join the Bolshevik government, and aim for a coalition that lasts.
- A Wait and See card, so an empty hand can never stall the game.
- A party select screen at the start.
- An alliance web between the three playable parties and the Bolsheviks. Cooperation, bloc and coalition levels have real effects on soviet votes, Brest-Litovsk, the spring elections and the Left SR coalition.
- A Parliament tab, drawn as a seat-by-seat hemicycle with d3, and an Opposition tab. The Kadets, the generals and the Bolsheviks can sanction or revolt against the party's policies.
- A Council of four active advisors that can be reshuffled, called in or replaced, and a Cabinet card that sets standing policies on land, food, war, order and labour.
- Unpopular laws can be phased in with compensation, passed by decree, or enforced against opponents when the party is strong enough.
- A new interface: a title banner, party emblems, a bar-chart sidebar with alliance badges and turn-to-turn arrows, and a "What changed" box after each choice.
- A GitHub Pages workflow that builds, checks and deploys the game.
- Placeholder art: card art, advisor portraits and party emblems are plain coloured frames with names until real art is added.
- A text-dump playtest mode for contributors.
- Per-party documentation, and a rewritten README for the Russian game.

### Changed

- The game is forked from Social Democracy and renamed "Red October: Fall of Empire", with a new package identifier, README, credits and a fork credit in the licence.
- Time moves in half-month turns until the February 1918 calendar reform, then monthly. Dates show "Early" or "Late" during half-month turns.
- The centre column is narrower, with a gap before the side panels. Below 900 pixels the sidebar moves above the content instead of squeezing it.
- Card subtitles fit inside the card.

### Fixed

- The side panels no longer flash when the game opens.
- The White victory can now be reached.
- The title banner's diagonal split no longer cuts through the title, and the small date line sits inside its frame.
- Faction labels are capitalised correctly.

### Removed

- The Weimar Germany scenes, including its cards, advisors and events, are removed from the game. The original history remains in the git log.
- The GitHub Pages workflow inherited from the original game.
- Native browser tooltips on cards are removed.

The original Social Democracy game's history (2024) is preserved in the git log and in [docs/upstream/social-democracy-changes.txt](docs/upstream/social-democracy-changes.txt).
