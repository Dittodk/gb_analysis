<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/** Returns the same JSON shape as frontend/src/data/mock.js, so the React app needs no changes. */
class SnapshotController extends Controller
{
    public function meta(): JsonResponse
    {
        return response()->json($this->span());
    }

    public function show(Request $request): JsonResponse
    {
        $q = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
        ]);
        [$from, $to] = [$q['from'], $q['to']];
        $span = $this->span();

        // The React app refers to categories and products by position, not by database id
        $categories = DB::table('categories')->orderBy('id')->get();
        $products = DB::table('products')->orderBy('id')->get();
        $catPos = $categories->pluck('id')->flip();
        $prodPos = $products->pluck('id')->flip();
        $between = fn (string $table) => DB::table($table)->whereBetween('date', [$from, $to]);

        return response()->json([
            'source' => 'api', ...$span, 'from' => $from, 'to' => $to,
            'branches' => DB::table('branches')->orderBy('position')->get()->map(fn ($b) => [
                'id' => $b->id, 'name' => $b->name, 'employees' => (int) $b->employees,
                'fixedAssets' => (float) $b->fixed_assets, 'loans' => (float) $b->loans, 'openingCash' => (float) $b->opening_cash,
            ]),
            'categories' => $categories->map(fn ($c) => ['id' => $catPos[$c->id], 'name' => $c->name, 'gst' => (float) $c->gst]),
            'products' => $products->map(fn ($p) => [
                'id' => $prodPos[$p->id], 'name' => $p->name, 'cat' => $catPos[$p->category_id],
                'price' => (float) $p->price, 'cost' => (float) $p->cost, 'sku' => $p->sku,
            ]),
            'paymentModes' => config('ganga.payment_modes'),
            'expenseHeads' => config('ganga.expense_heads'),
            'daily' => $this->daily($categories->pluck('name')),
            'targets' => (object) DB::table('sales_targets')->get()->mapWithKeys(fn ($t) => ["{$t->branch_id}|{$t->month}" => (float) $t->amount])->all(),
            'productSales' => $this->products($from, $to, $prodPos),
            'hourly' => $this->hourly($from, $to),
            'cashiers' => $between('cashier_facts')->groupBy('branch_id', 'employee_id')
                ->selectRaw('branch_id, employee_id, MAX(name) AS name, MAX(shift) AS shift, SUM(net) AS net, SUM(bills) AS bills, SUM(disc) AS disc, SUM(refund) AS refund')->get()
                ->map(fn ($c) => ['id' => $c->employee_id, 'name' => $c->name, 'b' => $c->branch_id, 'shift' => $c->shift, ...$this->floats($c, ['net', 'bills', 'disc', 'refund'])]),
            'reasons' => $between('reason_facts')->groupBy('branch_id', 'kind', 'reason')
                ->selectRaw('branch_id, kind, reason, SUM(amount) AS amount')->get()
                ->map(fn ($r) => ['b' => $r->branch_id, 'kind' => $r->kind, 'reason' => $r->reason, 'amount' => (float) $r->amount]),
            'audits' => $between('stock_audits')->orderBy('date')->get()->map(fn ($a) => [
                'date' => $this->day($a->date), 'b' => $a->branch_id, 'cat' => $catPos[$a->category_id], 'system' => (float) $a->system,
                'physical' => (float) $a->physical, 'variance' => $a->physical - $a->system, 'auditor' => $a->auditor,
            ]),
            'parties' => DB::table('parties')->get()->map(function ($p) {
                $age = array_values($this->floats($p, ['age_30', 'age_60', 'age_90', 'age_over']));

                return ['kind' => $p->kind, 'name' => $p->name, 'b' => $p->branch_id, 'age' => $age, 'total' => array_sum($age)];
            }),
            'vouchers' => $between('vouchers')->orderBy('date')->get()->map(fn ($v) => [
                'no' => $v->no, 'date' => $this->day($v->date), 'b' => $v->branch_id, 'type' => $v->type, 'party' => $v->party, 'ledger' => $v->ledger, 'amount' => (float) $v->amount,
            ]),
        ]);
    }

    private function span(): array
    {
        $r = DB::table('daily_facts')->selectRaw('MIN(date) AS a, MAX(date) AS z')->first();
        abort_if($r->z === null, 404, 'No sales data has arrived through the webhooks yet.');

        return ['asOf' => $this->day($r->z), 'dataStart' => $this->day($r->a)];
    }

    /** Every day since the start: growth, target and balance sheet figures need the history. */
    private function daily(Collection $categoryNames): Collection
    {
        $order = fn (?string $json, iterable $names) => collect($names)->map(fn ($n) => (float) (json_decode($json ?? '{}', true)[$n] ?? 0))->values();

        return DB::table('daily_facts AS d')
            ->leftJoin('tally_sales AS t', fn ($j) => $j->on('t.branch_id', '=', 'd.branch_id')->on('t.date', '=', 'd.date'))
            ->orderBy('d.date')->select('d.*', 't.net AS tally')->get()
            ->map(fn ($d) => [
                'date' => $this->day($d->date), 'b' => $d->branch_id,
                ...$this->floats($d, ['gross', 'disc', 'refund', 'comp', 'net', 'bills', 'visitors', 'cogs', 'waste', 'shrink', 'produced', 'draw', 'tally']),
                'compCost' => (float) $d->comp_cost, 'stockOpen' => (float) $d->stock_open, 'stockClose' => (float) $d->stock_close,
                'gstOut' => (float) $d->gst_out, 'gstIn' => (float) $d->gst_in,
                'cat' => $order($d->categories, $categoryNames), 'pay' => $order($d->payments, config('ganga.payment_modes')), 'exp' => $order($d->expenses, config('ganga.expense_heads')),
            ]);
    }

    private function products(string $from, string $to, Collection $position): Collection
    {
        $days = Carbon::parse($from)->diffInDays(Carbon::parse($to)) + 1;
        $prevFrom = Carbon::parse($from)->subDays((int) $days)->toDateString();
        $prevTo = Carbon::parse($from)->subDay()->toDateString();
        $key = fn ($r) => "{$r->branch_id}|{$r->product_id}";
        $group = fn () => DB::table('product_facts')->groupBy('branch_id', 'product_id');

        $prev = $group()->whereBetween('date', [$prevFrom, $prevTo])->selectRaw('branch_id, product_id, SUM(qty) AS qty, SUM(revenue) AS revenue')->get()->keyBy($key);
        $sold = $group()->where('date', '<=', $to)->where('qty', '>', 0)->selectRaw('branch_id, product_id, MAX(date) AS last')->get()->keyBy($key);
        $edge = fn (string $fn, string $column) => DB::table('product_facts AS p')
            ->joinSub($group()->whereBetween('date', [$from, $to])->selectRaw("branch_id, product_id, {$fn}(date) AS day"), 'e', fn ($j) => $j->on('e.branch_id', '=', 'p.branch_id')->on('e.product_id', '=', 'p.product_id')->on('e.day', '=', 'p.date'))
            ->get(['p.branch_id', 'p.product_id', "p.{$column} AS value"])->keyBy($key);
        $open = $edge('MIN', 'open');
        $close = $edge('MAX', 'close');

        $sum = $group()->whereBetween('date', [$from, $to])
            ->selectRaw('branch_id, product_id, SUM(qty) AS qty, SUM(revenue) AS revenue, SUM(cost) AS cost, SUM(waste) AS waste, SUM(shrink) AS shrink, SUM(comp) AS comp, SUM(produced) AS produced, AVG(available) AS available')
            ->get()->keyBy($key);

        // One row for every branch and product, because reports look each pair up
        return DB::table('branches')->orderBy('position')->pluck('id')->flatMap(fn ($b) => $position->map(function ($p, $productId) use ($b, $sum, $prev, $open, $close, $sold, $to) {
            $k = "{$b}|{$productId}";
            $row = $sum->get($k);

            return [
                'b' => $b, 'p' => $p, ...$this->floats($row, ['qty', 'revenue', 'cost', 'waste', 'shrink', 'comp', 'produced', 'available']),
                'prevQty' => (float) ($prev->get($k)?->qty ?? 0), 'prevRevenue' => (float) ($prev->get($k)?->revenue ?? 0),
                'open' => (float) ($open->get($k)?->value ?? 0), 'close' => (float) ($close->get($k)?->value ?? 0),
                'idleDays' => $sold->has($k) ? (int) Carbon::parse($sold->get($k)->last)->diffInDays(Carbon::parse($to)) : 999,
            ];
        })->values())->values();
    }

    /** Totals per branch, weekday (0 = Monday) and hour */
    private function hourly(string $from, string $to): Collection
    {
        $out = [];
        $rows = DB::table('hourly_facts')->whereBetween('date', [$from, $to])->groupBy('branch_id', 'date', 'hour')
            ->selectRaw('branch_id, date, hour, SUM(net) AS net, SUM(bills) AS bills, SUM(visitors) AS visitors')->get();
        foreach ($rows as $r) {
            $w = Carbon::parse($r->date)->dayOfWeekIso - 1;
            $o = &$out["{$r->branch_id}|{$w}|{$r->hour}"];
            $o ??= ['b' => $r->branch_id, 'w' => $w, 'h' => (int) $r->hour, 'net' => 0.0, 'bills' => 0.0, 'visitors' => 0.0];
            foreach (['net', 'bills', 'visitors'] as $k) {
                $o[$k] += (float) $r->$k;
            }
            unset($o);
        }

        return collect($out)->values();
    }

    private function floats(?object $row, array $keys): array
    {
        return collect($keys)->mapWithKeys(fn ($k) => [$k => (float) ($row->$k ?? 0)])->all();
    }

    private function day(string $date): string
    {
        return substr($date, 0, 10);
    }
}
