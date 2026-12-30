# Laravel API

Laravel 13, PHP 8.3 or later. The local database is SQLite (`database/database.sqlite`).

## Set up

`composer run setup` installs the packages, creates `.env` with a random secret for each sender, and creates the database. Running it again keeps your `.env`. Then run `php artisan serve` and keep `php artisan queue:work` running; it processes the webhooks.

## Endpoints

| Method | Address | Used by |
|---|---|---|
| POST | `/api/v1/webhooks/{pos,tally,footfall,stock}` | The systems that send data |
| GET | `/api/v1/meta` | React: first and last date |
| GET | `/api/v1/snapshot?from=YYYY-MM-DD&to=YYYY-MM-DD` | React: all figures |
| PUT | `/api/v1/targets` | React: sales targets |
| POST | `/api/v1/login`, `/api/v1/logout` | React: signing in and out |

Everything except `login` and the webhooks needs `Authorization: Bearer <token>`. `login` returns the token, which lasts 7 days.

## Sending a webhook

```json
{
  "event_id": "pos-ganga-nagar-2026-12-30",
  "type": "hours.daily",
  "data": [{ "branch_id": "ganga-nagar", "date": "2026-12-30", "hour": 18, "net": 14200, "bills": 82, "visitors": 115 }]
}
```

Headers: `X-Timestamp` (unix seconds) and `X-Signature`, the hex HMAC-SHA256 of `{timestamp}.{raw body}` using that sender's secret. The answer is `202`. Repeating an `event_id` is safe, and a new event for the same branch and date replaces the old figures.

| Sender | Event types |
|---|---|
| pos | `daily.closed`, `products.daily`, `cashiers.daily`, `reasons.daily` |
| footfall | `hours.daily` |
| stock | `stock.audited` |
| tally | `vouchers.posted`, `parties.updated`, `tally.sales` |

The fields for each type are in `config/ganga.php`. Rows that fail validation are not saved; look for `rejected` in the `webhook_events` table.
