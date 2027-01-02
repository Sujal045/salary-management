# Trade-offs

## One server and one package for the page and the API

- **Alternatives:** two hosted services, or one repository with a package for each part.
- **Why:** there is one address, one deploy and one `npm install`. The page and the API share an address, so no
  cross-origin setup is needed.
- **Cost:** page and server libraries sit in one `package.json`, and a change to either deploys both.
- **Change it when:** the page and the API need to be released or scaled separately.

## Node runs the server's TypeScript directly

- **Alternatives:** compile to JavaScript first, or use a tool such as `tsx`.
- **Why:** there is no build step for the server, and errors point to the lines we wrote.
- **Cost:** TypeScript features that need compiling, such as `enum`, are not allowed. `npm run typecheck` reports them.
- **Change it when:** a library we need depends on one of those features.

## The health check does not test the database

- **Alternative:** run a small query in the health check.
- **Why:** Render uses this check to decide whether the app works. The free database sleeps when idle, and a slow start
  should not make Render treat the app as broken.
- **Cost:** the check still answers 200 when the database is down.
- **Change it when:** the database is always on, or we add monitoring that needs to know.

## Money travels as text and is stored in whole minor units

- **Alternatives:** send and calculate with decimal numbers, or add a money library.
- **Why:** decimal numbers can lose a cent: in JavaScript, `0.29 * 100` is `28.999999999999996`. Moving the decimal point
  in the text is exact. The number of decimals for each currency comes from JavaScript's own `Intl`, so we keep no list.
- **Cost:** HR must type `50000.50`, without a thousands separator. `50,000` is refused, because in some countries the
  comma marks the decimals.
- **Change it when:** we need to split or multiply amounts, where a library would handle the rounding.

## CI starts each deploy

- **Alternative:** Render's own "deploy after CI passes" setting, which needs no secret. We used it first, and it works: the
  deploy we checked in Render used the commit that had passed.
- **Why:** we push failing tests on purpose. CI names the exact commit to deploy, so the rule can be read in our own code.
- **Cost:** the repository needs one secret, the deploy address. If two commits pass at almost the same time, the older one
  could be deployed last. The next passing commit corrects that.
- **Change it when:** we want less setup. Going back takes one line in `render.yaml` and removes the secret.

## One query decides the current salary

- **Alternative:** a rule in TypeScript for the employee page, and the same rule again in SQL for the insights.
- **Why:** the insights are calculated in SQL, so the rule has to exist there. With one copy, the page and the figures
  always agree. It is `currentSalaries` in `server/salary-repository.ts`.
- **Cost:** its tests need a database, so they are slower than plain ones.
- **Change it when:** the query becomes too slow. With 10,000 employees it is not: see [performance.md](performance.md).

## Tests run on PGlite, a PostgreSQL inside the test

- **Alternatives:** replace the database with a fake, or run a PostgreSQL server for the tests.
- **Why:** the tests run the real migrations and queries, and need nothing installed.
- **Cost:** it has a single connection, so two people saving at the same moment can't be tested. Its PostgreSQL version
  must match the live one: version 0.5 is PostgreSQL 18.
- **Change it when:** we rely on locks or on something PGlite does not support.

## The sample data is made for one fixed date

- **Alternative:** make it for the day the command runs, so that planned raises are always in the future.
- **Why:** the 10,000 employees are the same on every run, so figures and screenshots can be compared.
- **Cost:** it is made for 1 January 2027. The raises planned for April 2027 take effect as time passes.
- **Change it when:** the demo has to show planned raises after April 2027. The date is in `sample-data/generate.ts`.

## The last save of an employee's details wins

- **Alternatives:** a version number, so the second person is told to reload, or locking a record while someone edits it.
- **Why:** there is one HR Manager, so two people rarely edit the same employee at once. Salary changes are separate entries,
  so none is lost this way.
- **Cost:** if it does happen, one person's change to a name or job title disappears without a message.
- **Change it when:** more than one person uses the app. It needs one extra column and one message.

## "What we pay" is the yearly total of current salaries

- **Alternative:** add up what was really paid in the last 12 months.
- **Why:** it is easy to explain and to check against the employee list. Real cost needs part-months, and becomes payroll,
  which is out of scope.
- **Cost:** the total is not what left the bank this year. Someone who joined last week counts for a full year.
- **Change it when:** finance needs the real cost of a past period.

## US dollars use fixed rates kept in the code

- **Alternatives:** a table of rates in the database, or a service with live rates.
- **Why:** the figures change only when pay changes, and every dollar figure comes with the date of its rates. They are the
  European Central Bank's rates of 31 December 2026, kept in `shared/rates.ts` exactly as published.
- **Cost:** new rates need a deploy, and the dollar figures drift from today's value until then.
- **Change it when:** HR wants to update the rates, or to compare years at the rates of each year.

## Every page and search has its own address

- **Alternative:** keep the open page and the search in memory, without a library.
- **Why:** reload, the back button and a shared link all show the same page and the same search.
- **Cost:** one more library, React Router.
- **Change it when:** the app becomes a single screen.

## The look comes from Tailwind and shadcn/ui

- **Alternative:** our own CSS on plain HTML controls.
- **Why:** buttons, inputs and tables look finished, and show keyboard focus and mistakes clearly. The component code is copied
  into `web/components/ui`, so we can change it.
- **Cost:** more code in the repository, which we did not write, and long class names. We copied only the components we use,
  and left out the generator's font, animations and extra colours. Another component is copied in by hand.
- **Change it when:** ACME has its own design system.

## The pages load data with our own small function

- **Alternative:** TanStack Query, a library that also keeps answers and refreshes them.
- **Why:** each page loads one thing when it opens, and always wants the newest version. `web/use-api.ts` does that in about 30
  lines, and ignores a slow answer to an old search.
- **Cost:** nothing is kept between pages, so going back to the list loads it again.
- **Change it when:** several parts of one page need the same data, or loading again becomes noticeable.

## A salary is changed on its own page

- **Alternative:** a window over the employee's page, so that the salary history stays in view.
- **Why:** it works like adding and editing, has its own address, and needs no new component. The current salary is shown above
  the form.
- **Cost:** HR has to go back to see the older entries.
- **Change it when:** HR often needs the history while typing a new salary.

## Insights are tables, without a chart

- **Alternative:** a bar chart of the median in US dollars for each country, next to the table.
- **Why:** there are only six countries, so a table shows every figure exactly and is still quick to read. It needs no chart
  library.
- **Cost:** differences between countries are not visible at a glance.
- **Change it when:** there are many more countries, or HR wants to present the figures.

## A wrong last day can be changed or removed

- **Alternative:** HR can only record that the person came back.
- **Why:** a wrong date is an easy mistake. Recording a return instead would add a salary change that never happened.
- **Cost:** the raises it cancelled stay cancelled, so HR adds them again. The app does not keep who cancelled them or why.
- **Change it when:** HR often has to add raises again.

## A return is recorded once it has happened

- **Alternative:** a return date that can be in the future, in its own column.
- **Why:** recording a return removes the last day. With a future date, the person would count in every figure from today, with
  their old salary.
- **Cost:** HR can't plan a return. "Today" is the date in UTC, so in Japan a return can be recorded from 9 in the morning.
- **Change it when:** HR needs to plan returns. The list, the employee's page and every insight then have to use that column.

## The server asks about a large change

- **Alternative:** the page compares the two salaries and warns, and the server saves whatever it gets.
- **Why:** the rule is in one place, and nothing that uses the API can skip it. The server also knows which salary applies on
  the chosen date, which is not always the current one.
- **Cost:** HR sees the question only after pressing Save. Correcting a typing mistake is often a large change too, so it also
  has to be confirmed.
- **Change it when:** ACME wants another limit, or a second person to approve large changes.

## A planned raise is cancelled with one click

- **Alternative:** ask "Are you sure?" first, or offer to undo it.
- **Why:** the entry stays in the history with its amount, date and reason, and cancelling changes nobody's pay today.
- **Cost:** after a wrong click, HR has to add the raise again.
- **Change it when:** HR often cancels a raise by accident.

## One journey runs in a real browser

- **Alternative:** a browser test for every page.
- **Why:** the other tests already cover the rules and each page, with a made-up server or without the page. Only this one shows
  that the built page, the API and the database work together. It starts the app on PGlite, so it can't change the live data.
- **Cost:** a mistake that only shows in a browser, on a page outside this journey, is not caught. The test needs Chrome.
- **Change it when:** such a mistake reaches HR. That page then gets its own journey.

## Back returns to the page HR came from

- **Alternative:** a link to the page above, such as "All employees".
- **Why:** HR often searches, opens someone and wants the same results again. From Insights, it goes back to Insights.
- **Cost:** after saving a change, the first press shows the same employee, and the second one leaves their page. To see that a
  page was opened from a shared link, it reads a number that React Router keeps in the browser's history, which its
  documentation does not promise. Our test fails if that changes.
- **Change it when:** the app gets more levels of pages, where HR needs to see where they are.
