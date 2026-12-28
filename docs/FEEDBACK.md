# Player feedback: how it comes in, and how to sweep it

## How players send it
1. In the game, the 💬 button (menu, end screen, or top of the screen while playing) opens a short form.
   The game pauses while it is open.
2. The kid picks what it is about (something broke, too hard, too easy, an idea, I love it) and writes a few words.
3. A grown-up passes a simple check (type a number written in words), then either:
   - **Open GitHub to send:** opens a new issue in this repo with the form filled in (template
     `.github/ISSUE_TEMPLATE/feedback.yml`, label `feedback`). Nothing is sent until they press Create.
   - **Copy the text instead:** for grown-ups without GitHub. They paste it in a message to the owner.

The game itself never sends anything and makes no network calls. Before the text leaves the game,
`src/game/feedback.ts` removes emails, phone numbers, links and "my name is ..." phrases. The game adds only the
mission, difficulty, last checkpoint, device type (phone, tablet or computer), screen size and game version.

## How to sweep it (agents and people)
Run this whenever you are asked to "sweep feedback", and before picking new work from the roadmap.

```bash
gh issue list --label feedback --state open --json number,title,body,createdAt --limit 100
```

For each issue, oldest first:
1. **Safety first.** If it contains anything personal (a name, school, address, photo, contact details), edit the
   issue to remove it (`gh issue edit <n> --body ...`) before anything else. If it is unkind or not about the game,
   close it with a short, friendly comment.
2. **Group duplicates.** Several reports about the same thing become one change. Close the duplicates with
   "Thanks! Tracked in #<n>."
3. **Decide what makes sense,** using `docs/STORY.md`, `docs/ART_STYLE.md` and `AGENTS.md`:
   - **Bug:** reproduce it (the details say the mission, checkpoint and device), fix it, add a test.
   - **Too hard / too easy:** tune the numbers for that spot (gap sizes, timings, boss speed) or the difficulty
     table, so every mission stays finishable (the robot playthrough must pass).
   - **Idea:** if it fits the story, the art style and the kid-safety rules, and it is small, build it. If it is
     big, add it to `docs/ROADMAP.md` instead. If it does not fit (ads, chat, scary, mean, accounts), say no kindly.
   - **Love:** say thanks and close.
4. **Ship it** the normal way: one focused pull request per change, `Fixes #<n>` in the description so the issue
   closes when it merges, then `gh pr merge --squash --auto`.
5. **Reply** on every issue you close, in simple words a kid can read: what changed, and that it is live.
   Never ask for personal details.

Keep a short note of what the sweep did (issues read, fixed, put on the roadmap, declined) in the pull request
or your report.
