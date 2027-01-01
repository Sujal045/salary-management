# Working rules

Rules for AI work in this repository. The scope is in [docs/requirements.md](docs/requirements.md).
If a rule conflicts with the assessment brief, the brief wins. Say so when it happens.

## How we work

- The author must be able to explain and extend every line. If something can be simpler, make it simpler.
- When a product decision is unclear, stop and ask. Give two or three options, their cost, and your pick.
- Work on one phase at a time. Before it starts, agree on its list of behaviours.
- At the end of a phase, stop and wait for "go". Give a short summary: what we built, the main decision, the alternative
  and its cost. Then ask: "Was anything rejected, corrected or caught in this phase?"
- No invented numbers. Every figure in a document comes from something we ran.
- Say what you have not checked. Look up the current documentation for hosting and libraries instead of relying on memory.

## Test first, in every phase

1. Write one small test for one behaviour. If the code does not exist yet, add an empty version, so the test fails on its
   expectation and not on a type error or a missing file.
2. Run it. Show that it fails, and why.
3. Commit it as `test:` and push it before writing the code.
4. Write the simplest code that passes. Commit it as `feat:`.
5. Look for something to improve. If there is something real, commit it as `refactor:`, with no change in behaviour.

- If a new test passes at once, it does not need its own commit. Put it with a related behaviour, and check that it can
  fail by breaking the code for a moment. The browser journey at the end is the exception.
- Never create a failing commit after the code is written.
- Test behaviour, not implementation. Use PGlite instead of mocking our own database layer.
- No real clock, network or random values in tests. Pass the date in.
- All unit tests together finish in seconds.

## Code

- TypeScript strict mode everywhere.
- Thin layers: route (HTTP only), service (rules, no framework), repository (SQL).
- Calculate insights in SQL. Do not load all rows into Node.
- Check every input at the API: required, format, length limit, allowed values. Report all problems together, each with its field.
- Wrong input never causes a 500. An unexpected error never shows its details to the user.
- Migrations have their own command, separate from sample data.
- Scripts for measuring and testing do not sit beside production code.

## Money and dates

- Money is whole minor units plus a currency code. Never floating point. Not every currency has two decimals.
- Never add, average or sort amounts in different currencies without converting them first.
- Show the median before the average, and always show how many people are behind a figure.
- Salary records are never overwritten or deleted. A change is a new dated record. A cancelled raise is marked as cancelled.
- The current salary is the latest one in effect on the given date. A planned raise does not count yet.

## Commits

- Commit only when the author has agreed to it.
- One behaviour or one decision per commit. If the message needs "and", it is probably two commits.
- Tests, type-check and lint pass before every commit. In a `test:` commit, only the new test may fail.
- Prefixes say what really changed:
  - `test:` a test, usually failing until the next commit
  - `feat:` something the user or the API can now do
  - `fix:` a mistake in a finished behaviour, after a `test:` that shows it
  - `refactor:` better code, same behaviour
  - `build:`, `ci:`, `perf:`, `docs:` for tools and hosting, the pipeline, measuring or speed, and documents
- Add a body when there is a reason worth recording.
- Never squash, save up commits for the end, change dates, or split a commit to reach a number.
- CI runs the tests first, so a failing build shows the failing test.
- Only commits that pass CI go to the live address. A failing `test:` commit is never deployed.
- Never commit API keys, database URLs, personal data or the assessment `.docx`.

## Documents

- Change a document in the same commit as the code it describes. Start the README in the skeleton phase.
- `docs/trade-offs.md`: the decision, the alternatives, why, the cost, and when we would change it.
- Write about the product and our decisions, not about how the repository will look to a reader.

## AI log

[docs/ai-workflow.md](docs/ai-workflow.md) has an entry only when one of these happened:

- The author rejected or changed a suggestion.
- A test, a review or the running app caught an AI mistake.
- AI gave options and the author made a real choice.

Draft the entry when it happens and show it to the author. It goes into the same commit as the change:

> **Short title**
> - **Asked:** what the author wanted
> - **AI gave:** what it suggested or got wrong
> - **I decided:** the author writes this line
> - **Checked by:** what was run or read to be sure

- Never invent an entry, a reason or a check. Skip routine work.
- Save the starting prompt, and later prompts that change the direction, in [docs/ai/prompts.md](docs/ai/prompts.md).
