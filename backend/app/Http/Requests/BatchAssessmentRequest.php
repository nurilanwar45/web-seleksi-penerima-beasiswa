<?php

namespace App\Http\Requests;

use App\Models\Assessment;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Gate;

class BatchAssessmentRequest extends FormRequest
{
    public function authorize(): bool
    {
        $period = $this->route('period');
        if (!$period) {
            return false;
        }

        return Gate::allows('update', [Assessment::class, $period]);
    }

    public function rules(): array
    {
        return [
            'revision' => ['required', 'integer'],
            'assessments' => ['required', 'array', 'min:1'],
            'assessments.*.application_id' => ['required', 'integer', 'exists:applications,id'],
            'assessments.*.criterion_id' => ['required', 'integer', 'exists:criteria,id'],
            'assessments.*.value' => ['nullable', 'numeric'],
        ];
    }
}
