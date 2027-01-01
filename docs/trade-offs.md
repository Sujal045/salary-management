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
