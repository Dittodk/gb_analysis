<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Jobs\ProcessWebhookEvent;
use App\Models\WebhookEvent;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Stores the event and answers at once; the queue does the work. */
class WebhookController extends Controller
{
    public function __invoke(Request $request, string $source): JsonResponse
    {
        $event = $request->validate([
            'event_id' => ['required', 'string', 'max:100'],
            'type' => ['required', Rule::in(config("ganga.sources.$source"))],
            'data' => ['required', 'array', 'list', 'max:2000'],
            'data.*' => ['array'],
        ]);

        // Senders retry, so the same event can arrive twice. Only the first is processed.
        $saved = WebhookEvent::firstOrCreate(
            ['source' => $source, 'event_id' => $event['event_id']],
            ['type' => $event['type'], 'payload' => $event['data'], 'status' => 'received'],
        );

        if ($saved->wasRecentlyCreated) {
            ProcessWebhookEvent::dispatch($saved->id);
        }

        return response()->json(['event_id' => $saved->event_id, 'status' => $saved->status], 202);
    }
}
