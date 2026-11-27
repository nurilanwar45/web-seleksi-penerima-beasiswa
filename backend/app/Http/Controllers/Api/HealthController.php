<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $dbConnected = false;

        try {
            DB::select('SELECT 1');
            $dbConnected = true;
        } catch (\Throwable) {
            $dbConnected = false;
        }

        $status = $dbConnected ? 'ok' : 'degraded';

        return response()->json([
            'status' => $status,
            'database' => $dbConnected ? 'connected' : 'disconnected',
            'timestamp' => now()->toIso8601String(),
        ], $dbConnected ? 200 : 503);
    }
}

