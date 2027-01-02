# Requirements: Employee Salary Management

ACME's HR team manages salaries for 10,000 employees in several countries in Excel, which is tedious.
**The goal** is to let **one HR Manager** manage them in one place, and answer questions about how ACME pays people.

## What HR can do

1. Find an employee by name or email, country, department or job title.
2. Add and edit an employee, and see every mistake at once, each beside its field.
3. Change a salary from a date, with a reason, and see the whole history.
4. Get a warning before saving a change of more than 20%, up or down, from the salary it replaces.
5. Cancel a planned raise before it starts.
6. Record that someone has left, or has come back.
7. See headcount and pay (median first, then average) by country, and by job title within a country.
8. See who is paid more than 40% above or below the median for their job title and country, in groups of 5 or more.

## Main rules

- A salary is yearly, before tax, at full-time hours, in the currency of the employee's country.
- The current salary is the latest one in effect today. A planned raise does not count yet.
- Salary records are never overwritten. To correct one, add another for the same date; the latest entry counts.
- If a change is added before a planned raise, HR is told that the raise still applies.
- A leaver counts up to and including their last day. Raises planned after it are cancelled.
- Someone who comes back keeps their record and gets a new salary from the return date, recorded on that day or later.
- Country cannot be changed. A move is recorded as leaving, then a new record, which can use the same email.
- Countries are compared in USD, using fixed rates with their date shown.

## Left out, and why

| Left out | Why |
|---|---|
| Payroll, tax, payslips | A different product, with different rules in each country |
| Login, roles, approval steps | One user and made-up data. **Required before any real salary is entered** |
| CSV import | Needs its own preview and error handling. First thing to build next |
| Live exchange rates | Figures would change from day to day with no change in pay |
| Bonus, equity, pay by department | Base salary by country and job title answers the main questions first |

## Known limits

- Anyone with the link can see and change the data. The page says it is made up.
- If two people edit the same employee's details at once, the last save wins. Salary changes are never lost this way.
- Past job titles and departments, and the time between leaving and coming back, are not kept.
- Countries, departments and job titles are fixed lists that HR cannot edit in the app.
- A return cannot be recorded ahead of time.
- A joining date cannot be moved past the first salary entry, because entries are never changed.

**To confirm with ACME:** the 20% and 40% limits, full-time yearly salaries, USD, and leaving CSV import for later.
