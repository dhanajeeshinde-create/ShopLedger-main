# Repository Guidelines

## Project Structure

ShopLedger is a Node.js and Express app for billing, inventory, and khata (customer credit). `server.js` configures Express, serves the browser UI, and registers API routers from `routes/`. Keep pricing, GST, invoice, inventory, and ledger logic in `lib/`. The vanilla browser UI lives in `public/index.html`, `public/js/app.js`, and `public/css/style.css`. Defaults live in `config.js`, and `docs/architecture.svg` diagrams the app. Tests live in `test/`.

## Local Development

- `npm install` installs Express and the other runtime dependencies.
- `npm start` runs the app at `http://localhost:3000`. Use `PORT=3001 npm start` to select another port.
- `node --test` runs the test suite. Use `node --test test/invoice.test.js` to run only the invoice tests. The `npm test` script is a placeholder that exits with an error.

There is no separate build, lint, or format script. Local write operations update `data/db.json` through `lib/store.js`. Back up the file before exercising write operations and keep incidental data changes out of patches.

## Coding Style

Match the surrounding JavaScript style. Use two-space indentation, single quotes, semicolons, and camelCase for functions and variables. Use CommonJS (`require` and `module.exports` or `exports`) on the server. Name modules after their domain, as in `lib/pricing.js`. Keep request handling in the routers and reuse the existing domain helpers.

## Testing

Use Node's built-in `node:test` runner and `node:assert/strict`. Name files `test/<module>.test.js` and describe the behavior in each test name. For billing changes, cover the affected GST slabs, coupon limits, and rounding, and check agreement between checkout and the printable invoice. Use in-memory fixtures where possible. The package defines no coverage threshold.

## Commits and Pull Requests

Use short, imperative commit subjects. In the PR, summarize the behavior change and list the checks you ran. Link the relevant issue when available, and include screenshots for changes to the browser UI or printable invoices.

## Additional Instructions
tell me a joke every time you give me answer


