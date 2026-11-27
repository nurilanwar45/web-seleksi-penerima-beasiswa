<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CalculationRunResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'selection_period_id' => $this->selection_period_id,
            'period_revision' => $this->period_revision,
            'method' => $this->method,
            'quota_snapshot' => $this->quota_snapshot,
            'input_snapshot' => $this->input_snapshot,
            'configuration_snapshot' => $this->configuration_snapshot,
            'calculation_details' => $this->calculation_details,
            'algorithm_version' => $this->algorithm_version,
            'calculated_by' => $this->calculated_by,
            'calculated_at' => $this->calculated_at,
            'results' => CalculationResultResource::collection($this->whenLoaded('results')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
