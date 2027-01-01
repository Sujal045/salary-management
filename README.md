# Employee Salary Management

A web app for an HR Manager to manage the salaries of 10,000 employees in several countries, and to see how the
organization pays people. It replaces a set of Excel files.

The scope is in [docs/requirements.md](docs/requirements.md).

## Run it

You need Node 24.

```bash
npm install
npm start
```

The server listens on <http://localhost:3000>. To see that it is running, open <http://localhost:3000/api/health>.

## Check it

```bash
npm test
npm run typecheck
npm run lint
```
