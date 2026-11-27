<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AssessmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'application_id' => $this->application_id,
            'criterion_id' => $this->criterion_id,
            'value' => $this->value !== null ? (float) $this->value : null,
            'updated_by' => $this->updated_by,
            'updated_by_user' => new UserResource($this->whenLoaded('updatedByUser')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
