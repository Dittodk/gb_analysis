<?php

use App\Http\Controllers\Api\LoginController;
use App\Http\Controllers\Api\SnapshotController;
use App\Http\Controllers\Api\TargetController;
use App\Http\Controllers\Api\WebhookController;
use App\Http\Middleware\VerifyWebhookSignature;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    // Senders: POS, Tally, footfall counter, stock system
    Route::post('webhooks/{source}', WebhookController::class)
        ->whereIn('source', ['pos', 'tally', 'footfall', 'stock'])
        ->middleware([VerifyWebhookSignature::class, 'throttle:600,1']);

    Route::post('login', [LoginController::class, 'store'])->middleware('throttle:5,1');

    // The React app. These hold financial data, so they always need a signed-in user.
    Route::middleware(['auth:sanctum', 'throttle:120,1'])->group(function () {
        Route::post('logout', [LoginController::class, 'destroy']);
        Route::get('meta', [SnapshotController::class, 'meta']);
        Route::get('snapshot', [SnapshotController::class, 'show']);
        Route::put('targets', TargetController::class);
    });
});
