# Starting prompt: Employee Salary Management

We are building a web app that replaces the Excel files ACME's HR team uses for salaries.
The assessment brief is attached. Read it fully first, then read `CLAUDE.md`, which holds the rules for how we work.

I have to understand, explain and extend everything we write, so choose the simpler option whenever it does the job.

## What matters to me

- **Test first in every phase,** not only for the salary rules.
- **Try each rule on real HR examples before we build it.** For example, a raise planned for June must not block a change
  in April.
- **Think through the whole life of an employee record first:** joining, changing job, getting a raise, leaving.

I have a list of behaviours and will give it to you one phase at a time. Challenge it. Tell me when something is missing,
unnecessary or in the wrong order.

## The product

**User:** one HR Manager, for 10,000 employees in several countries.

**Goal:** manage salaries in one place, and answer questions about how the organization pays people.

What HR must be able to do:

1. Find an employee by name or email, country, department or job title.
2. Add and edit an employee, and see every mistake at once, each beside its field.
3. Change a salary from a date, with a reason, and see the whole history.
4. Be warned before saving an unusually large salary change.
5. Cancel a planned raise before it starts.
6. Record that someone has left, so they no longer count in the figures.
7. See how many people we have and what we pay by country, and by job title within a country.
8. See who is paid far from others with the same job title in the same country.

Left out: payroll, tax and payslips; approval steps; roles and permissions; live exchange rates; bonus and equity;
pay by department for now.

## Already decided

- **Stack:** TypeScript, Node 24, Express, Zod, Drizzle and PostgreSQL on the server. React, Vite, TanStack Query and
  shadcn/ui on the web. Vitest, Supertest, React Testing Library and Playwright for tests.
- **Database:** Neon when deployed, PGlite in tests.
- **Hosting:** one free Render service for both the page and the API.
- **Sample data:** a seed script creates 10,000 made-up employees, the same ones every time.

Tell me if you see a strong reason against any of these.

## Not decided yet

For each one, give me two or three options with their cost, and say which you would pick. I will choose.

1. The live page can be opened by anyone. How do we protect the data on it?
2. What counts as an "unusually large" salary change?
3. What counts as "paid far from others"? My first idea is more than 40% from the median, in groups of 5 or
   more. Is there a better rule that HR can still explain in one sentence?
4. HR has 10,000 people in Excel today. Do we need a CSV import now, or is it a known limit?
5. Someone leaves while a raise is planned, or comes back later. What happens?
6. Two people edit the same employee at once. What happens?

## Phases

Think, skeleton, domain rules, database, sample data, API, insights API, employee pages, salary and insights pages,
leavers, safer salary changes, ready to submit.

Put the health check and an empty page on the live address in the skeleton phase, before building anything on top.
We push failing tests on purpose, so Render must deploy only after CI passes.

Large change warnings and cancelling a raise come last on purpose. If time runs out, they become known limits.
The last phase includes measuring at 10,000 employees, the README, and a short demo video that I record.

## Start now

Do not write code yet.

1. Summarize the brief in your own words, in ten lines or fewer.
2. Give me the options for the open questions above, and add any I missed. Mark those I should ask the company about
   instead of deciding myself.
3. After I answer, draft `docs/requirements.md`, one page at most, for me to edit.

Then stop and wait for me.

# Later prompts

## Answers to the open questions

> 1A, 3A, 6A, 11A
>
> These are the changes, for others go with your picks

The AI had given lettered options for twelve questions. These four answers differ from its picks:

- **1A:** leave the live page open, with a "made-up data" notice.
- **3A:** "paid far from others" means more than 40% from the median.
- **6A:** when two people edit at once, the last save wins.
- **11A:** an employee's country cannot be changed.
