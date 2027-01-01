# Employee Salary Management

A web app for an HR Manager to manage the salaries of 10,000 employees in several countries, and to see how the
organization pays people. It replaces a set of Excel files.

The scope is in [docs/requirements.md](docs/requirements.md).

## Run it

You need Node 24.

```bash
npm install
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

## Check it

```bash
npm test
npm run typecheck
npm run lint
```
