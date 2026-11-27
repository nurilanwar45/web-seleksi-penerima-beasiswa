<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class SelectionPeriodResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'academic_year' => $this->academic_year,
            'method' => $this->method,
            'quota' => $this->quota,
            'status' => $this->status,
            'revision' => $this->revision,
            'created_by' => $this->created_by,
            'creator' => new UserResource($this->whenLoaded('creator')),
            'finalized_by' => $this->finalized_by,
            'finalized_at' => $this->finalized_at,
            'criteria_count' => $this->whenCounted('criteria'),
            'applications_count' => $this->whenCounted('applications'),
            'criteria' => CriterionResource::collection($this->whenLoaded('criteria')),
            'assessors' => UserResource::collection($this->whenLoaded('assessors')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
