<?php

/*
| Every webhook event type: the table it fills, the columns that identify a row
| (a repeated row replaces the old one) and the validation for each row.
*/

$branch = ['required', 'string', 'exists:branches,id'];
$date = ['required', 'date_format:Y-m-d'];
$amount = ['required', 'numeric'];
$text = ['required', 'string', 'max:120'];

return [
    // Added by the seeder when APP_ENV=local, never on a server
    'local_admin' => ['email' => env('LOCAL_ADMIN_EMAIL', 'admin@ganga.test'), 'password' => env('LOCAL_ADMIN_PASSWORD')],

    // One shared secret per sender. Requests are signed with it.
    'webhook_secrets' => [
        'pos' => env('WEBHOOK_SECRET_POS'),
        'tally' => env('WEBHOOK_SECRET_TALLY'),
        'footfall' => env('WEBHOOK_SECRET_FOOTFALL'),
        'stock' => env('WEBHOOK_SECRET_STOCK'),
    ],

    // Which sender may send which event
    'sources' => [
        'pos' => ['daily.closed', 'products.daily', 'cashiers.daily', 'reasons.daily'],
        'footfall' => ['hours.daily'],
        'stock' => ['stock.audited'],
        'tally' => ['vouchers.posted', 'parties.updated', 'tally.sales'],
    ],

    'payment_modes' => ['UPI', 'Cash', 'Card', 'Online delivery'],
    'expense_heads' => ['Salaries', 'Rent', 'Power & gas', 'Packaging', 'Delivery commission', 'Marketing', 'Maintenance', 'Miscellaneous'],

    'events' => [
        'daily.closed' => [
            'table' => 'daily_facts',
            'keys' => ['branch_id', 'date'],
            'json' => ['categories', 'payments', 'expenses'],
            'rules' => [
                'branch_id' => $branch, 'date' => $date,
                'gross' => $amount, 'disc' => $amount, 'refund' => $amount, 'comp' => $amount, 'net' => $amount,
                'bills' => ['required', 'integer', 'min:0'], 'visitors' => ['required', 'integer', 'min:0'],
                'cogs' => $amount, 'waste' => $amount, 'shrink' => $amount, 'comp_cost' => $amount,
                'stock_open' => $amount, 'produced' => $amount, 'stock_close' => $amount,
                'gst_out' => $amount, 'gst_in' => $amount, 'draw' => $amount,
                // Objects: {"Breads": 1200.5}, {"UPI": 900}, {"Rent": 400}. Missing names count as zero.
                'categories' => ['present', 'array'], 'categories.*' => ['numeric'],
                'payments' => ['present', 'array'], 'payments.*' => ['numeric'],
                'expenses' => ['present', 'array'], 'expenses.*' => ['numeric'],
            ],
        ],
        'products.daily' => [
            'table' => 'product_facts',
            'keys' => ['branch_id', 'product_id', 'date'],
            'rules' => [
                'branch_id' => $branch, 'product_id' => ['required', 'integer', 'exists:products,id'], 'date' => $date,
                'qty' => $amount, 'revenue' => $amount, 'cost' => $amount, 'waste' => $amount, 'shrink' => $amount, 'comp' => $amount,
                'open' => $amount, 'produced' => $amount, 'close' => $amount, 'available' => ['required', 'numeric', 'between:0,1'],
            ],
        ],
        'hours.daily' => [
            'table' => 'hourly_facts',
            'keys' => ['branch_id', 'date', 'hour'],
            'rules' => ['branch_id' => $branch, 'date' => $date, 'hour' => ['required', 'integer', 'between:0,23'], 'net' => $amount, 'bills' => $amount, 'visitors' => $amount],
        ],
        'cashiers.daily' => [
            'table' => 'cashier_facts',
            'keys' => ['branch_id', 'date', 'employee_id'],
            'rules' => ['branch_id' => $branch, 'date' => $date, 'employee_id' => $text, 'name' => $text, 'shift' => $text, 'net' => $amount, 'bills' => $amount, 'disc' => $amount, 'refund' => $amount],
        ],
        'reasons.daily' => [
            'table' => 'reason_facts',
            'keys' => ['branch_id', 'date', 'kind', 'reason'],
            'rules' => ['branch_id' => $branch, 'date' => $date, 'kind' => ['required', 'in:discount,complimentary,refund'], 'reason' => $text, 'amount' => $amount],
        ],
        'stock.audited' => [
            'table' => 'stock_audits',
            'keys' => ['branch_id', 'date', 'category_id'],
            'rules' => ['branch_id' => $branch, 'date' => $date, 'category_id' => ['required', 'integer', 'exists:categories,id'], 'system' => $amount, 'physical' => $amount, 'auditor' => $text],
        ],
        'vouchers.posted' => [
            'table' => 'vouchers',
            'keys' => ['no'],
            'rules' => ['no' => $text, 'date' => $date, 'branch_id' => $branch, 'type' => ['required', 'in:Sales,Purchase,Payment,Receipt,Journal,Contra'], 'party' => $text, 'ledger' => $text, 'amount' => $amount],
        ],
        'parties.updated' => [
            'table' => 'parties',
            'keys' => ['kind', 'branch_id', 'name'],
            'rules' => ['kind' => ['required', 'in:debtor,creditor'], 'branch_id' => $branch, 'name' => $text, 'age_30' => $amount, 'age_60' => $amount, 'age_90' => $amount, 'age_over' => $amount],
        ],
        // Net sales as posted in Tally, compared with POS in the reconciliation reports
        'tally.sales' => [
            'table' => 'tally_sales',
            'keys' => ['branch_id', 'date'],
            'rules' => ['branch_id' => $branch, 'date' => $date, 'net' => $amount],
        ],
    ],
];
