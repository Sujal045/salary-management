# AI log

Moments where the author changed a suggestion, made a real choice, or something caught an AI mistake.

## Think

> **No login on the live page**
> - **Asked:** how to protect the data on a page anyone can open
> - **AI gave:** open page, one shared login or user accounts; it suggested the shared login
> - **I decided:** open page with a "made-up data" notice. Reason: Focusing on core functionality as of now.
> - **Checked by:** nothing to run yet

> **Paid far from others means 40% from the median**
> - **Asked:** whether there is a better rule than 40% from the median in groups of 5 or more
> - **AI gave:** 40%, 30% or a statistical rule; it suggested 30%
> - **I decided:** keep 40%. Reason: 30% gap between salaries can be considered as normal.
> - **Checked by:** nothing to run yet

> **The last save wins**
> - **Asked:** what happens when two people edit the same employee at once
> - **AI gave:** last save wins, a version number or locking; it suggested the version number
> - **I decided:** the last save wins. Reason: There is only one user (HR) so focus on core functionalities rather than adding more complexity.
> - **Checked by:** nothing to run yet

> **Country cannot be changed**
> - **Asked:** nothing; AI raised the question of someone moving to another country
> - **AI gave:** never allow it, or ask for a new salary in the same save; it suggested the second
> - **I decided:** never allow it; a move becomes a second record. Reason: Country is an integral part of a salary record, as it determines the currency, taxation, and applicable payroll regulations. Changing the country on an existing record could compromise historical salary data and reporting accuracy. Creating a separate record for a country change ensures data integrity, preserves salary history, and provides a clear audit trail.
> - **Checked by:** nothing to run yet

## Skeleton

> **A broken web address gave a 500**
> - **Asked:** wrong input never causes a 500
> - **AI gave:** an error handler that treated every error as unexpected, so the address `/%zz` gave a 500
> - **I decided:** Malformed URLs and invalid client inputs should return a 400 Bad Request, while 500 errors should be reserved for unexpected server-side failures.
> - **Checked by:** opening the address on the running server; then a failing test, and the fix that made it pass

## Domain rules

> **An impossible date got two messages**
> - **Asked:** every mistake reported together, each with its field
> - **AI gave:** a joining date check that also ran on impossible dates, so 30 February was reported twice
> - **I decided:** Validate the date format and validity first, and run business-rule checks only if the date is valid, avoiding redundant error messages.
> - **Checked by:** the test for reporting every mistake failed; it passes now that an impossible date stops further checks

> **A wrong claim that failing commits went live**
> - **Asked:** only commits that pass CI go live
> - **AI gave:** a claim that Render had deployed three failing tests. It came from GitHub's list of deploys, which names the
>   newest commit on the branch and not the one that Render used. CI was changed to start each deploy because of this claim
> - **I decided:** Deploy only the exact commit that passed CI, rather than the latest commit on the branch, to prevent unverified code from reaching production.
> - **Checked by:** the author opened two of the deploys in Render, one before and one after the change. Both used a commit that
>   had passed CI

## Database

> **A test that could not fail**
> - **Asked:** a failing test before each rule
> - **AI gave:** a test for "the latest entry for a date counts" that passed before the rule existed, and committed it as a
>   failing test. PostgreSQL had picked the right entry by luck
> - **I decided:** Enforce proper TDD by ensuring the test genuinely fails before implementation, with one commit for the failing test and another for the fix, without unnecessary verification commits.
> - **Checked by:** taking the rule out again. The test still passed, so it was changed until it failed without the rule.
>   The two test commits were then combined into one

## API

> **A test that did not reach the code it was for**
> - **Asked:** one clear mistake beside the email when two people save the same one at the same moment
> - **AI gave:** a check before saving, plus a second safeguard for that moment. The test passed without the safeguard, because
>   its two requests never really overlapped
> - **I decided:** Rely on the database's unique constraint to prevent duplicate emails, avoiding race conditions and unnecessary pre-save checks.
> - **Checked by:** removing the safeguard before the commit. The check before saving was then dropped when nothing else is
>   wrong, so the database alone decides, and the test fails without that rule

## Insights

> **A query that was only slow on a freshly filled database**
> - **Asked:** the list of people paid more than 40% from the median
> - **AI gave:** a query that passed every test, but ran for more than 30 seconds with 10,000 employees when PostgreSQL had
>   no statistics yet. It worked out the salaries again for each person
> - **I decided:** Work out each person's current salary once per query and reuse it, so the query stays fast whether or not PostgreSQL has up-to-date statistics.
> - **Checked by:** timing it on the sample data with and without statistics. After the change, both take about 0.1 seconds

## Employee pages

> **One rule written twice**
> - **Asked:** a salary history that says which entry is current, planned, past, corrected or cancelled
> - **AI gave:** code that worked out the current salary a second time in TypeScript, although we had agreed that one query
>   decides it
> - **I decided:** Keep the database query as the single source of truth for determining the current salary. Duplicating the same logic in TypeScript could lead to inconsistent results if the business rules change in the future.
> - **Checked by:** reading the code against `docs/trade-offs.md`. It now uses the query's answer, and the same test passes

> **Buttons without an outline**
> - **Asked:** links that look like buttons, such as "Edit details" and "Next"
> - **AI gave:** two border styles that cancelled each other, so the buttons looked like plain text. Every test passed, because
>   the tests do not load the styles
> - **I decided:** Use the shared Button component for these links, because it keeps only one of two clashing styles, and check the buttons visually. Functional tests alone cannot guarantee that UI elements appear as intended.
> - **Checked by:** pictures of the running pages, before and after the change

## Leavers

> **A return that has not happened yet**
> - **Asked:** someone who comes back keeps their record, and gets a new salary from the return date
> - **AI gave:** two options, after noticing that a future return date would count the person from today with their old salary:
>   allow only today or earlier, or store the return date and use it in every list and insight
> - **I decided:** Allow only today or past dates for employee returns. Supporting future returns would introduce additional complexity in employee status, salary calculations and reporting, which is unnecessary for the current scope.
> - **Checked by:** tests that refuse a future date, and the insight figures before leaving, after leaving and after the return

> **Cancelled raises shown as not cancelled**
> - **Asked:** tell HR which raises are cancelled when a last day is recorded
> - **AI gave:** an API answer that read the raises before cancelling them, so each one said `"cancelled": false`. The test did
>   not look at that field
> - **I decided:** Return the updated state of cancelled raises after saving to ensure consistency between the API response and the database. Extend the test to verify the cancellation status explicitly.
> - **Checked by:** reading the answer of the running app. The test now checks the field, and failed before the fix

## Ready to submit

> **No way back inside the app**
> - **Asked:** a Back button, after using the app and needing the browser's own button
> - **AI gave:** pages with no way back except the menu. It then offered two options: return to the page HR came from, or always
>   go to the page above
> - **I decided:** Return to the page HR came from, so that search results are not lost. Always going to the full list would mean searching again among 10,000 employees.
> - **Checked by:** a test that goes back to the same search, and trying it from Insights and from a shared link
