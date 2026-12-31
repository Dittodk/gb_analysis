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
        User::factory()->create(['username' => 'asha', 'password' => 'correct-password']);
        $token = $this->postJson('/api/v1/login', ['username' => 'asha', 'password' => 'correct-password'])->assertOk()->json('token');

        $this->withToken($token)->getJson('/api/v1/meta')->assertStatus(404); // signed in, but no figures yet
        $this->withToken($token)->postJson('/api/v1/logout')->assertNoContent();
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/v1/meta')->assertStatus(401);
    }

    public function test_wrong_details_get_the_same_answer_and_are_limited(): void
    {
        User::factory()->create(['username' => 'asha', 'password' => 'correct-password']);
        $known = $this->postJson('/api/v1/login', ['username' => 'asha', 'password' => 'wrong'])->assertStatus(422)->json('message');
        $unknown = $this->postJson('/api/v1/login', ['username' => 'nobody', 'password' => 'wrong'])->assertStatus(422)->json('message');
        $this->assertSame($known, $unknown);
        foreach (range(1, 3) as $_) {
            $this->postJson('/api/v1/login', ['username' => 'asha', 'password' => 'wrong']);
        }
        $this->postJson('/api/v1/login', ['username' => 'asha', 'password' => 'correct-password'])->assertStatus(429);
    }

    public function test_an_expired_token_is_refused(): void
    {
        $token = User::factory()->create()->createToken('dashboard', ['*'], now()->subMinute())->plainTextToken;
        $this->withToken($token)->getJson('/api/v1/meta')->assertStatus(401);
    }

    public function test_the_user_command_adds_someone_and_resets_their_password(): void
    {
        $this->artisan('gb:user', ['username' => 'Asha'])->expectsQuestion('Password (at least 10 characters)', 'short')->assertFailed();
        $this->artisan('gb:user', ['username' => 'Asha'])->expectsQuestion('Password (at least 10 characters)', 'first-password')->assertSuccessful();
        $this->postJson('/api/v1/login', ['username' => 'ASHA', 'password' => 'first-password'])->assertOk();

        $this->artisan('gb:user', ['username' => 'asha'])->expectsQuestion('Password (at least 10 characters)', 'second-password')->assertSuccessful();
        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->postJson('/api/v1/login', ['username' => 'asha', 'password' => 'first-password'])->assertStatus(422);
    }
}
