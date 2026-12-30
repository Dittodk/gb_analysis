<?php

namespace App\Jobs;

use App\Models\WebhookEvent;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\ValidationException;
use Throwable;

class ProcessWebhookEvent implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public array $backoff = [10, 60];

    public function __construct(public int $eventId) {}

    public function handle(): void
    {
        $event = WebhookEvent::findOrFail($this->eventId);
        if ($event->status === 'processed') {
            return;
        }

        $spec = config('ganga.events')[$event->type];
        $columns = array_filter(array_keys($spec['rules']), fn ($rule) => ! str_contains($rule, '.'));

        try {
            $rows = [];
            foreach ($event->payload as $row) {
                // Only listed columns are kept, so a payload can never write to anything else
                $clean = Arr::only(Validator::make($row, $spec['rules'])->validate(), $columns);
                foreach ($spec['json'] ?? [] as $key) {
                    $clean[$key] = json_encode($clean[$key]);
                }
                $rows[] = $clean + ['updated_at' => now()];
            }
        } catch (ValidationException $e) {
            // Bad data will not improve by retrying
            $event->update(['status' => 'rejected', 'error' => $e->getMessage()]);

            return;
        }

        DB::transaction(function () use ($event, $spec, $rows) {
            foreach (array_chunk($rows, 500) as $chunk) {
                DB::table($spec['table'])->upsert($chunk, $spec['keys']);
            }
            $event->update(['status' => 'processed', 'error' => null, 'processed_at' => now()]);
        });
    }

    public function failed(?Throwable $e): void
    {
        WebhookEvent::whereKey($this->eventId)->update(['status' => 'failed', 'error' => mb_substr((string) $e?->getMessage(), 0, 1000)]);
    }
}
