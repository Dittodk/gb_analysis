<?php

namespace App\Console\Commands;

use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Support\Str;

class CreateUser extends Command
{
    protected $signature = 'gb:user {email}';

    protected $description = 'Add someone who can sign in, or change their password';

    public function handle(): int
    {
        $email = $this->argument('email');
        if (! filter_var($email, FILTER_VALIDATE_EMAIL)) {
            $this->error('That is not an email address.');

            return self::FAILURE;
        }
        $password = (string) $this->secret('Password (at least 10 characters)');
        if (strlen($password) < 10) {
            $this->error('The password needs at least 10 characters.');

            return self::FAILURE;
        }
        $user = User::updateOrCreate(['email' => $email], ['name' => Str::before($email, '@'), 'password' => $password]);
        $user->tokens()->delete(); // a new password signs out every device
        $this->info("$email can now sign in.");

        return self::SUCCESS;
    }
}
