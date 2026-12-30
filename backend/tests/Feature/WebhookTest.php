<?php

namespace Tests\Feature;

use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class WebhookTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(MasterDataSeeder::class);
        config(['ganga.webhook_secrets' => ['pos' => 'pos-secret', 'footfall' => 'foot-secret', 'tally' => 'tally-secret', 'stock' => null]]);
    }

    private function send(string $source, array $body, ?string $secret = null, ?int $time = null): TestResponse
    {
        $json = json_encode($body);
        $time ??= time();

        return $this->call('POST', "/api/v1/webhooks/$source", server: [
            'CONTENT_TYPE' => 'application/json', 'HTTP_ACCEPT' => 'application/json', 'HTTP_X_TIMESTAMP' => (string) $time,
            'HTTP_X_SIGNATURE' => hash_hmac('sha256', "$time.$json", $secret ?? config("ganga.webhook_secrets.$source") ?? ''),
        ], content: $json);
    }

    private function hour(array $change = [], string $id = 'e1'): array
    {
        return ['event_id' => $id, 'type' => 'hours.daily', 'data' => [$change + ['branch_id' => 'jakkur', 'date' => '2026-12-30', 'hour' => 18, 'net' => 500, 'bills' => 4, 'visitors' => 9]]];
    }

    private function day(array $change = []): array
    {
        $n = ['gross', 'disc', 'refund', 'comp', 'net', 'bills', 'visitors', 'cogs', 'waste', 'shrink', 'comp_cost', 'stock_open', 'produced', 'stock_close', 'gst_out', 'gst_in', 'draw'];

        return ['event_id' => 'd1', 'type' => 'daily.closed', 'data' => [$change + ['branch_id' => 'jakkur', 'date' => '2026-12-30', 'categories' => ['Cakes' => 70, 'Breads' => 30], 'payments' => ['UPI' => 100], 'expenses' => []] + array_fill_keys($n, 100)]];
    }

    public function test_a_signed_event_is_saved(): void
    {
        $this->send('footfall', $this->hour())->assertStatus(202);
        $this->assertDatabaseHas('hourly_facts', ['branch_id' => 'jakkur', 'hour' => 18, 'visitors' => 9]);
        $this->assertDatabaseHas('webhook_events', ['event_id' => 'e1', 'status' => 'processed']);
    }

    public function test_bad_signature_old_timestamp_and_missing_secret_are_refused(): void
    {
        $this->send('footfall', $this->hour(), 'wrong')->assertStatus(401);
        $this->send('footfall', $this->hour(), null, time() - 600)->assertStatus(401);
        $this->send('stock', $this->hour())->assertStatus(503);
        $this->assertDatabaseCount('webhook_events', 0);
    }

    public function test_a_sender_cannot_send_another_senders_events(): void
    {
        $this->send('pos', $this->hour())->assertStatus(422);
    }

    public function test_repeated_events_are_ignored_and_corrections_replace(): void
    {
        $this->send('footfall', $this->hour());
        $this->send('footfall', $this->hour(['visitors' => 99]))->assertStatus(202);
        $this->assertDatabaseHas('hourly_facts', ['visitors' => 9]);
        $this->send('footfall', $this->hour(['visitors' => 12], 'e2'));
        $this->assertDatabaseCount('hourly_facts', 1);
        $this->assertDatabaseHas('hourly_facts', ['visitors' => 12]);
    }

    public function test_invalid_rows_are_rejected_and_extra_fields_dropped(): void
    {
        $this->send('footfall', $this->hour(['branch_id' => 'nowhere']))->assertStatus(202);
        $this->assertDatabaseHas('webhook_events', ['event_id' => 'e1', 'status' => 'rejected']);
        $this->send('footfall', $this->hour(['id' => 777, 'unknown' => 'x'], 'e2'));
        $this->assertDatabaseHas('webhook_events', ['event_id' => 'e2', 'status' => 'processed']);
        $this->assertDatabaseMissing('hourly_facts', ['id' => 777]);
    }

    public function test_figures_need_a_signed_in_user(): void
    {
        $this->getJson('/api/v1/meta')->assertStatus(401);
        $this->getJson('/api/v1/snapshot?from=2026-12-01&to=2026-12-30')->assertStatus(401);
        $this->putJson('/api/v1/targets', ['targets' => ['jakkur|2026-12' => 1]])->assertStatus(401);
    }

    public function test_snapshot_returns_the_shape_react_expects(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->getJson('/api/v1/meta')->assertStatus(404);

        $this->send('pos', $this->day())->assertStatus(202);
        $this->send('footfall', $this->hour());
        $json = $this->getJson('/api/v1/snapshot?from=2026-12-30&to=2026-12-30')->assertOk()
            ->assertJsonPath('asOf', '2026-12-30')->assertJsonCount(9, 'branches')->assertJsonCount(45 * 9, 'productSales')->json();

        $this->assertEquals([30, 70, 0, 0, 0, 0, 0, 0], $json['daily'][0]['cat']);
        $this->assertEquals([100, 0, 0, 0], $json['daily'][0]['pay']);
        $this->assertEquals(array_fill(0, 8, 0), $json['daily'][0]['exp']);
        $this->assertSame(['b' => 'jakkur', 'w' => 2, 'h' => 18], array_intersect_key($json['hourly'][0], ['b' => 1, 'w' => 1, 'h' => 1]));
        $this->getJson('/api/v1/snapshot?from=2026-12-30&to=2026-12-01')->assertStatus(422);
    }

    public function test_targets_are_checked_and_saved(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->putJson('/api/v1/targets', ['targets' => ['jakkur|2026-12' => 2500000]])->assertOk();
        $this->putJson('/api/v1/targets', ['targets' => ['jakkur|2026-12' => 2600000]])->assertOk();
        $this->assertSame(2600000.0, (float) DB::table('sales_targets')->sole()->amount);
        $this->putJson('/api/v1/targets', ['targets' => ['jakkur|2026-13' => 1]])->assertStatus(422);
        $this->putJson('/api/v1/targets', ['targets' => ['nowhere|2026-12' => 1]])->assertStatus(422);
    }
}
