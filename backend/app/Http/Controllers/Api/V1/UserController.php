<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\SelectionPeriod;
use App\Models\User;
use App\Services\AuditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Hash;

class UserController extends Controller
{
    public function __construct(
        private AuditService $auditService
    ) {}

    public function index(Request $request): JsonResponse
    {
        Gate::authorize('viewAny', User::class);

        $users = User::query()
            ->orderBy('role')
            ->orderBy('name')
            ->get();

        return response()->json([
            'data' => UserResource::collection($users),
        ]);
    }

    public function store(StoreUserRequest $request): JsonResponse
    {
        Gate::authorize('create', User::class);

        $validated = $request->validated();

        $user = User::create([
            'name' => trim($validated['name']),
            'email' => strtolower(trim($validated['email'])),
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
        ]);

        if ($user->isAssessor()) {
            SelectionPeriod::query()
                ->where('status', '!=', 'finalized')
                ->each(fn ($period) => $period->assessors()->syncWithoutDetaching([$user->id]));
        }

        $this->auditService->log(
            $request->user(),
            'user.created',
            'User',
            $user->id,
            null,
            ['role' => $user->role]
        );

        return response()->json([
            'message' => 'Akun penilai berhasil dibuat.',
            'data' => new UserResource($user),
        ], 201);
    }

    public function show(User $user): JsonResponse
    {
        Gate::authorize('view', $user);

        return response()->json([
            'data' => new UserResource($user),
        ]);
    }

    public function update(UpdateUserRequest $request, User $user): JsonResponse
    {
        Gate::authorize('update', $user);

        if ($user->isAdmin()) {
            return response()->json([
                'message' => 'Akun admin tidak dapat diubah melalui endpoint pengelolaan penilai.',
            ], 403);
        }

        $validated = $request->validated();
        $updates = [];

        if (isset($validated['name'])) {
            $updates['name'] = trim($validated['name']);
        }
        if (isset($validated['email'])) {
            $updates['email'] = strtolower(trim($validated['email']));
        }
        if (!empty($validated['password'])) {
            $updates['password'] = Hash::make($validated['password']);
        }

        $user->update($updates);

        $this->auditService->log(
            $request->user(),
            'user.updated',
            'User',
            $user->id
        );

        return response()->json([
            'message' => 'Akun penilai berhasil diperbarui.',
            'data' => new UserResource($user->fresh()),
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        Gate::authorize('delete', $user);

        if ($user->isAdmin()) {
            return response()->json([
                'message' => 'Akun admin tidak dapat dihapus.',
            ], 403);
        }

        $userId = $user->id;
        $user->delete();

        $this->auditService->log(
            $request->user(),
            'user.deleted',
            'User',
            $userId
        );

        return response()->json([
            'message' => 'Akun penilai berhasil dihapus.',
        ]);
    }
}

