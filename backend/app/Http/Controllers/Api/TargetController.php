<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** PUT {"targets": {"ganga-nagar|2026-12": 3500000}} */
class TargetController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $targets = $request->validate([
            'targets' => ['required', 'array', 'max:500'],
            'targets.*' => ['required', 'integer', 'between:0,10000000000'],
        ])['targets'];

        $branches = DB::table('branches')->pluck('id')->all();
        $rows = [];
        foreach ($targets as $key => $amount) {
            [$branch, $month] = array_pad(explode('|', (string) $key, 2), 2, '');
            if (! in_array($branch, $branches, true) || ! preg_match('/^\d{4}-(0[1-9]|1[0-2])$/', $month)) {
                throw ValidationException::withMessages(['targets' => "“{$key}” is not a known branch and month."]);
            }
            $rows[] = ['branch_id' => $branch, 'month' => $month, 'amount' => $amount, 'updated_at' => now()];
        }
        DB::table('sales_targets')->upsert($rows, ['branch_id', 'month'], ['amount', 'updated_at']);

        return response()->json(['saved' => count($rows)]);
    }
}
