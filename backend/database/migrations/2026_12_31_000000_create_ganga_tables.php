<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $money = fn (Blueprint $t, array $names) => array_map(fn ($n) => $t->decimal($n, 14, 2)->default(0), $names);
        $units = fn (Blueprint $t, array $names) => array_map(fn ($n) => $t->decimal($n, 12, 3)->default(0), $names);

        Schema::create('branches', function (Blueprint $t) use ($money) {
            $t->string('id', 40)->primary();
            $t->string('name');
            $t->unsignedSmallInteger('position')->default(0);
            $t->unsignedSmallInteger('employees')->default(0);
            $money($t, ['fixed_assets', 'loans', 'opening_cash']);
        });
        Schema::create('categories', function (Blueprint $t) {
            $t->id();
            $t->string('name')->unique();
            $t->decimal('gst', 5, 4)->default(0);
        });
        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('sku', 40)->unique();
            $t->string('name');
            $t->foreignId('category_id')->constrained();
            $t->decimal('price', 10, 2);
            $t->decimal('cost', 10, 2);
        });

        Schema::create('webhook_events', function (Blueprint $t) {
            $t->id();
            $t->string('source', 20);
            $t->string('event_id', 100);
            $t->string('type', 40);
            $t->longText('payload');
            $t->string('status', 20)->index();
            $t->text('error')->nullable();
            $t->timestamp('processed_at')->nullable();
            $t->timestamps();
            $t->unique(['source', 'event_id']);
        });

        $fact = function (string $table, array $unique, Closure $columns) {
            Schema::create($table, function (Blueprint $t) use ($unique, $columns) {
                $t->id();
                $t->string('branch_id', 40);
                $t->foreign('branch_id')->references('id')->on('branches');
                $columns($t);
                $t->timestamp('updated_at')->nullable();
                $t->unique($unique);
            });
        };

        $fact('daily_facts', ['branch_id', 'date'], function (Blueprint $t) use ($money) {
            $t->date('date')->index();
            $money($t, ['gross', 'disc', 'refund', 'comp', 'net', 'cogs', 'waste', 'shrink', 'comp_cost', 'stock_open', 'produced', 'stock_close', 'gst_out', 'gst_in', 'draw']);
            $t->unsignedInteger('bills')->default(0);
            $t->unsignedInteger('visitors')->default(0);
            $t->json('categories');
            $t->json('payments');
            $t->json('expenses');
        });
        $fact('product_facts', ['branch_id', 'product_id', 'date'], function (Blueprint $t) use ($money, $units) {
            $t->foreignId('product_id')->constrained();
            $t->date('date')->index();
            $units($t, ['qty', 'waste', 'shrink', 'comp', 'open', 'produced', 'close']);
            $money($t, ['revenue', 'cost']);
            $t->decimal('available', 5, 4)->default(1);
        });
        $fact('hourly_facts', ['branch_id', 'date', 'hour'], function (Blueprint $t) use ($money, $units) {
            $t->date('date')->index();
            $t->unsignedTinyInteger('hour');
            $money($t, ['net']);
            $units($t, ['bills', 'visitors']);
        });
        $fact('cashier_facts', ['branch_id', 'date', 'employee_id'], function (Blueprint $t) use ($money, $units) {
            $t->date('date')->index();
            $t->string('employee_id', 40);
            $t->string('name');
            $t->string('shift', 40);
            $money($t, ['net', 'disc', 'refund']);
            $units($t, ['bills']);
        });
        $fact('reason_facts', ['branch_id', 'date', 'kind', 'reason'], function (Blueprint $t) use ($money) {
            $t->date('date')->index();
            $t->string('kind', 20);
            $t->string('reason', 120);
            $money($t, ['amount']);
        });
        $fact('stock_audits', ['branch_id', 'date', 'category_id'], function (Blueprint $t) use ($money) {
            $t->date('date')->index();
            $t->foreignId('category_id')->constrained();
            $money($t, ['system', 'physical']);
            $t->string('auditor', 120);
        });
        $fact('vouchers', ['no'], function (Blueprint $t) use ($money) {
            $t->string('no', 120);
            $t->date('date')->index();
            $t->string('type', 20);
            $t->string('party', 120);
            $t->string('ledger', 120);
            $money($t, ['amount']);
        });
        $fact('parties', ['kind', 'branch_id', 'name'], function (Blueprint $t) use ($money) {
            $t->string('kind', 10);
            $t->string('name', 120);
            $money($t, ['age_30', 'age_60', 'age_90', 'age_over']);
        });
        $fact('tally_sales', ['branch_id', 'date'], function (Blueprint $t) use ($money) {
            $t->date('date')->index();
            $money($t, ['net']);
        });
        $fact('sales_targets', ['branch_id', 'month'], function (Blueprint $t) use ($money) {
            $t->char('month', 7);
            $money($t, ['amount']);
        });
    }

    public function down(): void
    {
        foreach (['sales_targets', 'tally_sales', 'parties', 'vouchers', 'stock_audits', 'reason_facts', 'cashier_facts', 'hourly_facts', 'product_facts', 'daily_facts', 'webhook_events', 'products', 'categories', 'branches'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
