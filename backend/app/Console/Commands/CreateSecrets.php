<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

/** Fills in any empty WEBHOOK_SECRET_* or LOCAL_ADMIN_PASSWORD line in .env. Never changes one that is already set. */
class CreateSecrets extends Command
{
    protected $signature = 'gb:secrets';

    protected $description = 'Create the missing secrets in .env';

    public function handle(): int
    {
        $file = base_path('.env');
        $text = preg_replace_callback('/^(WEBHOOK_SECRET_\w+|LOCAL_ADMIN_PASSWORD)=[ \t]*\r?$/m', fn ($m) => $m[1].'='.bin2hex(random_bytes($m[1] === 'LOCAL_ADMIN_PASSWORD' ? 8 : 32)), file_get_contents($file), -1, $count);
        file_put_contents($file, $text);
        $this->info("$count secrets created.");

        return self::SUCCESS;
    }
}
