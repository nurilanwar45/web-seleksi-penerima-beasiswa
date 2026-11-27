<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateCriteriaBatchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'criteria' => ['required', 'array', 'min:1'],
            'criteria.*.id' => ['nullable', 'integer'],
            'criteria.*.code' => ['required', 'string', 'max:20'],
            'criteria.*.name' => ['required', 'string', 'max:255'],
            'criteria.*.type' => ['required', 'string', 'in:benefit,cost'],
            'criteria.*.weight_percent' => ['required', 'numeric', 'min:0', 'max:100'],
            'criteria.*.unit' => ['nullable', 'string', 'max:50'],
            'criteria.*.min_value' => ['nullable', 'numeric'],
            'criteria.*.max_value' => ['nullable', 'numeric'],
            'criteria.*.integer_only' => ['nullable', 'boolean'],
            'criteria.*.sort_order' => ['nullable', 'integer', 'min:0'],
        ];
    }

    public function withValidator($validator): void
    {
        $validator->after(function ($validator) {
            $criteria = $this->input('criteria', []);
            $totalWeight = array_sum(array_column($criteria, 'weight_percent'));

            if (abs($totalWeight - 100) > 0.01) {
                $validator->errors()->add(
                    'criteria',
                    "Total bobot kriteria harus 100%. Saat ini: {$totalWeight}%"
                );
            }
        });
    }
}
