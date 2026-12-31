<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class CreateUser extends Command
{
    protected $signature = 'gb:user {username}';

    protected $description = 'Add someone who can sign in, or change their password';

    public function handle(): int
    {
        $username = Str::lower($this->argument('username'));
        if (! preg_match('/^[a-z0-9._@-]{3,100}$/', $username)) {
            $this->error('Use 3 or more letters, numbers, dots, dashes or underscores.');

            return self::FAILURE;
        }
        $password = (string) $this->secret('Password (at least 10 characters)');
        if (strlen($password) < 10) {
            $this->error('The password needs at least 10 characters.');

            return self::FAILURE;
        }
        $user = User::updateOrCreate(['username' => $username], ['name' => $username, 'password' => $password]);
        $user->tokens()->delete(); // a new password signs out every device
        $this->info("$username can now sign in.");

        return self::SUCCESS;
    }
}
