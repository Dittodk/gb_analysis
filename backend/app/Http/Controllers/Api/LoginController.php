<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class LoginController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'string', 'email'], 'password' => ['required', 'string']]);
        $user = User::where('email', $data['email'])->first();

        // Do the same work for an unknown email, so the answer time does not show which emails exist
        $matches = $user ? Hash::check($data['password'], $user->password) : (Hash::make($data['password']) && false);
        if (! $matches) {
            throw ValidationException::withMessages(['email' => 'The email or password is not correct.']);
        }

        return response()->json(['token' => $user->createToken('dashboard', ['*'], now()->addDays(7))->plainTextToken, 'name' => $user->name]);
    }

    public function destroy(Request $request): Response
    {
        $request->user()->currentAccessToken()->delete();

        return response()->noContent();
    }
}
