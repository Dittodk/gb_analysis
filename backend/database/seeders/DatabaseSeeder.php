<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(MasterDataSeeder::class);

        // A sign-in for this computer only. On a server use: php artisan gb:user <username>
        $admin = config('ganga.local_admin');
        if (app()->isLocal() && $admin['password']) {
            User::updateOrCreate(['username' => $admin['username']], ['name' => 'Local admin', 'password' => $admin['password']]);
        }
    }
}
