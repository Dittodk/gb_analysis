<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['username' => ['required', 'string', 'max:100'], 'password' => ['required', 'string']]);
        $user = User::where('username', Str::lower($data['username']))->first();

        // Do the same work for an unknown username, so the answer time does not show which ones exist
        $matches = $user ? Hash::check($data['password'], $user->password) : (Hash::make($data['password']) && false);
        if (! $matches) {
            throw ValidationException::withMessages(['username' => 'The username or password is not correct.']);
        }

        return response()->json(['token' => $user->createToken('dashboard', ['*'], now()->addDays(7))->plainTextToken, 'name' => $user->name]);
    }

    public function destroy(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }
}
