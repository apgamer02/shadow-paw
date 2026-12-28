# Instructions for AI agents (and people) working on Shadow Paw

Shadow Paw: Miko's Night Mission is a 3D browser game for kids. A ninja cat named Miko sneaks across
night-time rooftops. It is built by a parent and child with help from AI agents. Read this whole file
before you change anything.

Read these too:
- `docs/STORY.md`: the story, chapters, bosses, power chain and difficulty modes. The source of truth for game content.
- `docs/ART_STYLE.md`: the "Blocky + night glow" look. Every new model must follow it.
- `docs/ROADMAP.md`: what to build next, in order. Pick work from here unless you were given a specific task.
- `docs/FEEDBACK.md`: how players send feedback, and how to sweep it. Sweep open `feedback` issues before roadmap work.

## Commands

```bash
npm ci            # install
npm run dev       # play locally at http://127.0.0.1:5173/shadow-paw/
npm test          # unit tests and the robot playthrough
npm run check     # typecheck + tests + build. Must pass before every pull request.
```

## How the code is laid out

| Path | What it is |
|---|---|
| `src/data/levels/` | Missions as plain data (roofs, coins, guards, checkpoints, goal, story text). Add missions here. |
| `src/game/physics.ts` | Movement and jumping rules. No graphics. |
| `src/game/mission-state.ts` | Hearts, coins, sunrise timer, win and lose. No graphics. |
| `src/game/difficulty.ts` | Easy, Medium, Hard numbers. |
| `src/game/obstacles.ts` | Rules for moving platforms, bouncy awnings, crumbling tiles, fans, searchlights, steam vents, laser tripwires, swinging signs, neon tiles, conveyor belts, wind blowers, flower pots and rolling barrels. No graphics. |
| `src/game/squeaks.ts`, `src/game/twins.ts` | Boss rules for Squeaks the Rat Scout and the Cheese Twins. No graphics. |
| `src/game/ship.ts` | Rat Ship boss rules (sailing, cannonballs, rocking, corking cannons). No graphics. |
| `src/game/sense.ts` | Cat-Sense timing (how long hidden things show, and the rest after). No graphics. |
| `src/game/gull.ts` | Captain Gull boss rules (flight loop, fish drops, tags while Miko is in the air). No graphics. |
| `src/game/robot.ts` | Big Cheese's robot boss rules (walk, stomp shockwaves, overheat, gears the yarn yanks out). No graphics. |
| `src/game/boss.ts` | Boss rules (Brutus: walk, wind up, charge, crash and get dizzy, take hits) and powers. No graphics. |
| `preview.html`, `src/preview.ts` | Close-up character preview for `npm run dev`. |
| `src/game/obstacle-view.ts`, `src/game/fx.ts` | Obstacle models and particle effects. |
| `src/engine/audio.ts` | Sound effects made in code (no sound files). |
| `src/game/feedback.ts` | Player feedback: cleaning out personal details, the grown-up check, the GitHub issue link. No graphics. |
| `src/game/progress.ts` | Saves progress on the device only. |
| `src/game/style.ts` | Colors, materials and the `block()` helper for the art style. |
| `src/game/characters.ts` | Miko, kittens, Rat Gang lookouts, coins. |
| `src/game/world.ts` | Builds the 3D city for a mission. |
| `src/engine/` | Renderer (bloom), keyboard and touch input. |
| `src/main.ts` | Menu, game loop, camera and on-screen display. |
| `tests/` | Vitest tests. `playthrough.test.ts` makes a robot play every mission. |

Keep game rules in files with no graphics code, so they can be tested. Keep content in `src/data/`.

## Rules that always apply

1. **Kid safety comes first.** This game is played by children.
   - No ads, no in-app purchases, no chat, no accounts, no analytics or tracking, no collecting names, emails or other personal data.
   - No network calls at runtime. The game must work fully offline after the first load. No external fonts, CDNs or images from other sites.
   - Feedback (the 💬 button) is the one way out: a grown-up check, then the grown-up's browser opens a pre-filled GitHub issue
     they choose to submit. The game sends nothing itself, and `src/game/feedback.ts` strips personal details. Keep it that way.
   - Cartoon action only. Nobody gets hurt: bosses get dizzy and give up. Nothing scary, gory or mean. Kind, simple language.
2. **Follow the story and art style docs.** New bosses, powers and chapters must fit the story and power chain there. Update the doc in the same pull request when you add to it.
3. **Small, focused pull requests.** One feature or fix per pull request. Never push to `main`; it is protected.
4. **Tests.** Add or update tests for any rule or mission you add. `npm run check` must pass.
5. **Every mission must be finishable.** Each mission has a `route` the robot player follows in `tests/playthrough.test.ts`. Keep it passing. If a new mission needs a new move or obstacle, teach the robot that move.
9. **Variety.** Every few roofs should add a different challenge (height change, moving platform, bouncer, crumbling tiles, fan, plank, searchlight, lookout). Avoid long stretches of plain "run and jump".
6. **Phones matter.** Every feature must work with touch controls and run smoothly on a mid-range phone. Test at 1280x720 and at a phone size such as 844x390.
7. **Few libraries.** Only add a library when there is no simple way without it, and say why in the pull request.
8. **Keep it readable.** Plain names, short functions, a one-line comment at the top of each file saying what it is for.

## How changes get merged

Everything auto-merges. There is no owner approval step. After you open a pull request, turn on auto-merge:

```bash
gh pr merge --squash --auto
```

It merges by itself as soon as the `build-and-test` check passes (typecheck, tests, robot playthrough, build),
then the live game updates a minute later. So the checks are the only safety net: never weaken or skip them.

For bigger changes (a new boss, power, chapter, library, or a change to saving data, the build or the look),
explain in the pull request, in plain words, what changes and why.

After it merges, open https://apgamer02.github.io/shadow-paw/ and play the part you changed to make sure it works.

## Pull request description

Write it for a parent and an 11-year-old: what changed, why, and how to try it. Add a screenshot for anything
visible. The template in `.github/pull_request_template.md` has the checklist.

## Hosting

Every merge to `main` is built and published by `.github/workflows/deploy.yml` to
https://apgamer02.github.io/shadow-paw/ . The game is a PWA, so it works offline after the first visit.
App store builds (Capacitor wrapping the same web build) are planned; see `docs/ROADMAP.md`.
