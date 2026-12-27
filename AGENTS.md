# Instructions for AI agents (and people) working on Shadow Paw

Shadow Paw: Miko's Night Mission is a 3D browser game for kids. A ninja cat named Miko sneaks across
night-time rooftops. It is built by a parent and child with help from AI agents. Read this whole file
before you change anything.

Read these too:
- `docs/STORY.md`: the story, chapters, bosses, power chain and difficulty modes. The source of truth for game content.
- `docs/ART_STYLE.md`: the "Blocky + night glow" look. Every new model must follow it.
- `docs/ROADMAP.md`: what to build next, in order. Pick work from here unless you were given a specific task.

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
| `src/game/obstacles.ts` | Rules for moving platforms, bouncy awnings, crumbling tiles, fans, searchlights, steam vents, laser tripwires and swinging signs. No graphics. |
| `src/game/boss.ts` | Boss rules (Brutus: walk, wind up, charge, crash and get dizzy, take hits) and powers. No graphics. |
| `preview.html`, `src/preview.ts` | Close-up character preview for `npm run dev`. |
| `src/game/obstacle-view.ts`, `src/game/fx.ts` | Obstacle models and particle effects. |
| `src/engine/audio.ts` | Sound effects made in code (no sound files). |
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
   - Cartoon action only. Nobody gets hurt: bosses get dizzy and give up. Nothing scary, gory or mean. Kind, simple language.
2. **Follow the story and art style docs.** Don't invent new main characters, change the story, or change the look without owner review.
3. **Small, focused pull requests.** One feature or fix per pull request. Never push to `main`; it is protected.
4. **Tests.** Add or update tests for any rule or mission you add. `npm run check` must pass.
5. **Every mission must be finishable.** Each mission has a `route` the robot player follows in `tests/playthrough.test.ts`. Keep it passing. If a new mission needs a new move or obstacle, teach the robot that move.
9. **Variety.** Every few roofs should add a different challenge (height change, moving platform, bouncer, crumbling tiles, fan, plank, searchlight, lookout). Avoid long stretches of plain "run and jump".
6. **Phones matter.** Every feature must work with touch controls and run smoothly on a mid-range phone. Test at 1280x720 and at a phone size such as 844x390.
7. **No new libraries** without owner review.
8. **Keep it readable.** Plain names, short functions, a one-line comment at the top of each file saying what it is for.

## Small changes vs major changes

Small changes can be merged once all checks pass. Examples: a new mission using existing moves, tuning numbers,
bug fixes, new decorations, better models in the same style, tests, typo fixes.

**Major changes need the owner's review before merging.** Add the label `needs-owner-review` to the pull request
and explain in plain, simple words what changes and why. Major means any of:
- new or upgraded dependencies (`package.json`, `package-lock.json`)
- build, hosting or workflow changes (`vite.config.ts`, `.github/`, `scripts/`)
- changes to `AGENTS.md`, `CLAUDE.md` or `docs/STORY.md`
- a new main character, boss, chapter, power or story change
- anything touching saving data, the network, the app manifest or app store setup
- a change to the art style

The `major-change-guard` check finds most of these automatically and blocks merging until the owner adds the
`owner-approved` label. Never add `owner-approved` yourself; only the owner does that.

## Pull request description

Write it for a parent and an 11-year-old: what changed, why, and how to try it. Add a screenshot for anything
visible. The template in `.github/pull_request_template.md` has the checklist.

## Hosting

Every merge to `main` is built and published by `.github/workflows/deploy.yml` to
https://apgamer02.github.io/shadow-paw/ . The game is a PWA, so it works offline after the first visit.
App store builds (Capacitor wrapping the same web build) are planned; see `docs/ROADMAP.md`.
