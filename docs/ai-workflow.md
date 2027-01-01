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

> **Failing commits reached the live app**
> - **Asked:** only commits that pass CI go live
> - **AI gave:** Render's "after CI passes" setting, and a first check with one failing commit that seemed to prove it.
>   When CI passes for one commit, Render deploys the newest commit on the branch. Three times that was a failing test,
>   pushed while the previous commit was still being checked
> - **I decided:** Deploy only the exact commit that passed CI, rather than the latest commit on the branch, to prevent unverified code from reaching production.
> - **Checked by:** comparing the times of the CI results and the deploys on GitHub
