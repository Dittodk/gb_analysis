<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * X-Timestamp: unix seconds
 * X-Signature: hex HMAC-SHA256 of "{timestamp}.{raw body}" with the sender's secret
 */
class VerifyWebhookSignature
{
    private const MAX_AGE = 300;

    public function handle(Request $request, Closure $next): Response
    {
        $secret = config('ganga.webhook_secrets.'.$request->route('source'));
        abort_if(blank($secret), 503, 'This webhook source has no secret configured.');

        $time = (string) $request->header('X-Timestamp');
        abort_unless(ctype_digit($time) && abs(time() - (int) $time) <= self::MAX_AGE, 401, 'The timestamp is missing or too old.');

        $expected = hash_hmac('sha256', $time.'.'.$request->getContent(), $secret);
        abort_unless(hash_equals($expected, (string) $request->header('X-Signature')), 401, 'The signature does not match.');

        return $next($request);
    }
}
