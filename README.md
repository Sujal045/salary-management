# Employee Salary Management

A web app for an HR Manager to manage the salaries of 10,000 employees in several countries, and to see how the
organization pays people. It replaces a set of Excel files.

**Live app:** <https://salary-management-cg1x.onrender.com>. It runs on a free service that sleeps when nobody uses it, so
the first visit can take about a minute. All the data is made up.

The scope is in [docs/requirements.md](docs/requirements.md), and the main choices are in
[docs/trade-offs.md](docs/trade-offs.md). How fast it is with 10,000 employees is in
[docs/performance.md](docs/performance.md).

## Set up the database

You need Node 24. Install the packages:

```bash
npm install
```

Put the address of a PostgreSQL 18 database in a file named `.env`. Git ignores this file.

```
DATABASE_URL=postgres://...
```

Then create the tables. Running it again is safe: it applies only what is missing.

```bash
npm run migrate
```

Fill it with 10,000 made-up employees, the same ones every time:

```bash
npm run seed
```

If the database already has employees, the command stops and changes nothing. To **delete them all** and restore the
sample data, run `npm run seed -- --replace`. Check the address in `.env` first.

After a change in `server/schema.ts`, `npm run generate:migration` writes the next migration file.

## Run it

```bash
npm run build
npm start
```

Open <http://localhost:3000>. One server delivers both the page and the API. To see only that it is running, open
<http://localhost:3000/api/health>.

While developing, run these in two terminals and open the address that Vite prints. Both restart when a file changes.

```bash
npm run dev:server
npm run dev:web
```

## The API

| Request | What it does |
|---|---|
| `GET /api/employees` | 25 employees at a time. Takes `search`, `country`, `department`, `jobTitle` and `page` |
| `GET /api/employees/:id` | One employee with every salary entry |
| `POST /api/employees` | Adds an employee with a starting salary |
| `PUT /api/employees/:id` | Changes the details, but not the country or the salaries |
| `POST /api/employees/:id/salaries` | Changes the salary from a date, and gives the next raise that still applies. A change of more than 20% needs `"confirmed": "yes"` |
| `POST /api/employees/:id/salaries/:salaryId/cancel` | Cancels a raise that has not started yet. It stays in the history |
| `PUT /api/employees/:id/leaving-date` | Records the last day at work, and gives the raises it cancels |
| `DELETE /api/employees/:id/leaving-date` | Removes a last day recorded by mistake. Cancelled raises stay cancelled |
| `POST /api/employees/:id/return` | Records that someone came back, with a new salary from that day. A large change is confirmed in the same way |
| `GET /api/insights/countries` | People, median, average and yearly total for each country, in its own currency and in US dollars |
| `GET /api/insights/job-titles?country=Japan` | The same figures for each job title in one country. Groups of fewer than 5 are marked |
| `GET /api/insights/far-from-median` | People paid more than 40% from the median of their job title and country |

Amounts are sent as text, such as `"50000.50"`, and come back in the smallest unit, such as cents. Mistakes come back with
status 400 as a list of `problems`, each with its `field` and `message`.

## Check it

```bash
npm test
npm run typecheck
npm run lint
```

One test follows HR through the whole app in a real browser. It needs Google Chrome and the built page, and uses its own
database:

```bash
npm run build
npm run test:browser
```
