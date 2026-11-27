<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CalculationResultResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'calculation_run_id' => $this->calculation_run_id,
            'application_id' => $this->application_id,
            'student_identity_snapshot' => $this->student_identity_snapshot,
            'score' => (float) $this->score,
            'rank' => $this->rank,
            'recommendation_status' => $this->recommendation_status,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
