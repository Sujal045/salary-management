# Performance with 10,000 employees

Measured on 2 January 2027 with the sample data: 10,000 employees and 40,824 salary entries. Each request ran 20 times, one
after the other, because one HR Manager uses the app. Times are in milliseconds, the median first.

| Request | On a laptop | | Live app, over the internet | |
|---|--:|--:|--:|--:|
| | Median | Slowest | Median | Slowest |
| First page of the list | 28 | 49 | 122 | 328 |
| Last page of the list | 40 | 44 | 118 | 236 |
| Search by part of a name | 41 | 42 | 121 | 175 |
| Search by country and job title | 23 | 24 | 110 | 121 |
| One employee with their history | 2 | 4 | 90 | 161 |
| Pay by country | 29 | 44 | 115 | 329 |
| Pay by job title in India | 24 | 26 | 111 | 135 |
| Paid far from the median | 41 | 43 | 127 | 182 |

The laptop has an Intel i7-10850H and ran PostgreSQL 18.7. The live app uses the free plans of Render and Neon.

**What we decided:** every answer takes well under half a second, so there is no cache, no stored totals and no extra index.
Each figure is worked out from the salary entries when HR opens the page, so it is never out of date.

**Right after filling the database,** the search by country and job title took 740 ms. PostgreSQL had no statistics about the
new rows yet and chose a slow way to join them. It collects them by itself, and then the search takes 23 ms.

**Not measured:** many people at once, more than 10,000 employees, and the first visit after the free service has been asleep.

To measure again, start the app and run `node measure/speed.ts http://localhost:3000`. It only reads.
