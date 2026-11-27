<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

class AuditService
{
    /**
     * Log an audit action.
     */
    public function log(
        ?User $actor,
        string $action,
        string $entityType,
        ?int $entityId = null,
        ?int $selectionPeriodId = null,
        ?array $metadata = null
    ): AuditLog {
        // Remove any sensitive data from metadata
        if ($metadata) {
            unset($metadata['password'], $metadata['token'], $metadata['secret']);
        }

        return AuditLog::create([
            'actor_id' => $actor?->id,
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'selection_period_id' => $selectionPeriodId,
            'metadata' => $metadata,
            'created_at' => now(),
        ]);
    }
}
