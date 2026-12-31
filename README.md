# Ganga Bakers Business Analysis

One Git repository holds both apps:

- `frontend/` – React app. Runs today on dummy data.
- `backend/` – Laravel 13 API: webhooks in, one JSON snapshot out. See `backend/README.md`.

## Run it

Needs Node 20 or later, PHP 8.3 or later and Composer. Once after cloning, from this folder:

```
npm run setup
```

Then:

```
npm start
```

This runs the website (http://localhost:5173), the API (http://127.0.0.1:8000) and the queue worker together. Sign in with `LOCAL_ADMIN_USERNAME` and `LOCAL_ADMIN_PASSWORD` from `backend/.env`. The first time, run `npm run demo` in a second terminal to fill the database with the dummy data; it takes a couple of minutes to appear.

| Command | What it does |
|---|---|
| `npm run dev` | Website alone on dummy data, with a demo sign-in (`DEMO` in `frontend/src/data/api.js`) that is not real security |
| `npm run demo` | Sends the dummy data to the API as signed webhooks |
| `npm test` | Tests both apps |
| `npm run build` | Production website in `frontend/dist` |

To add a person or change a password, run `php artisan gb:user <username>` in `backend`.

## Where things are

| What | File |
|---|---|
| Branches, products, prices, categories | `frontend/src/data/masters.js` |
| Dummy data | `frontend/src/data/mock.js` |
| Switch between dummy data and the API | `frontend/src/data/api.js` |
| Totals and groupings | `frontend/src/lib/model.js` |
| Chart types | `frontend/src/lib/charts.js` |
| Reports, one file per group | `frontend/src/reports/` |

To add a report, add an entry to its group file. The menu, address and tests pick it up.

## Definitions

- Net sales = gross sales − discounts − refunds, without GST.
- Gross profit = net sales − cost of goods sold.
- Net profit = gross profit − wastage − shrinkage − cost of free items − expenses.
- Conversion = bills ÷ visitors.
- "Previous period" is the same number of days just before. "Last year" is 52 weeks earlier, so weekdays match.

## Going live

Set `VITE_API_URL` to the public API address and rebuild. In `backend/.env` set `APP_ENV=production`, `APP_DEBUG=false` and a MySQL or PostgreSQL database. Add users with `php artisan gb:user`. Still to build: the AI-written recommendations.
