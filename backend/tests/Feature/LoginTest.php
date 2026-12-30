<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LoginTest extends TestCase
{
    use RefreshDatabase;

    public function test_sign_in_use_the_token_and_sign_out(): void
    {
        User::factory()->create(['email' => 'a@example.test', 'password' => 'correct-password']);
        $token = $this->postJson('/api/v1/login', ['email' => 'a@example.test', 'password' => 'correct-password'])->assertOk()->json('token');

        $this->withToken($token)->getJson('/api/v1/meta')->assertStatus(404); // signed in, but no figures yet
        $this->withToken($token)->postJson('/api/v1/logout')->assertNoContent();
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/v1/meta')->assertStatus(401);
    }

    public function test_wrong_details_get_the_same_answer_and_are_limited(): void
    {
        User::factory()->create(['email' => 'a@example.test', 'password' => 'correct-password']);
        $known = $this->postJson('/api/v1/login', ['email' => 'a@example.test', 'password' => 'wrong'])->assertStatus(422)->json('message');
        $unknown = $this->postJson('/api/v1/login', ['email' => 'b@example.test', 'password' => 'wrong'])->assertStatus(422)->json('message');
        $this->assertSame($known, $unknown);
        foreach (range(1, 3) as $_) {
            $this->postJson('/api/v1/login', ['email' => 'a@example.test', 'password' => 'wrong']);
        }
        $this->postJson('/api/v1/login', ['email' => 'a@example.test', 'password' => 'correct-password'])->assertStatus(429);
    }

    public function test_an_expired_token_is_refused(): void
    {
        $token = User::factory()->create()->createToken('dashboard', ['*'], now()->subMinute())->plainTextToken;
        $this->withToken($token)->getJson('/api/v1/meta')->assertStatus(401);
    }
}
