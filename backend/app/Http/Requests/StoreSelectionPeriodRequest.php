<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class StoreSelectionPeriodRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255'],
            'academic_year' => ['required', 'string', 'max:20'],
            'method' => ['nullable', 'string', 'in:SAW,TOPSIS'],
            'quota' => ['nullable', 'integer', 'min:1'],
            'copy_from_period_id' => ['nullable', 'integer', 'exists:selection_periods,id'],
        ];
    }
}
