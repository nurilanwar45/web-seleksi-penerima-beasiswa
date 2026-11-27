<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class UpdateSelectionPeriodRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'academic_year' => ['sometimes', 'required', 'string', 'max:20'],
            'method' => ['nullable', 'string', 'in:SAW,TOPSIS'],
            'quota' => ['sometimes', 'integer', 'min:1'],
        ];
    }
}
