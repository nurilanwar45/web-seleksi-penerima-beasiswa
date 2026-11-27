<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $period = $this->route('period');
        $periodId = $period?->id ?? $period;

        return [
            'student_id' => [
                'required',
                'integer',
                'exists:students,id',
                Rule::unique('applications')->where(function ($query) use ($periodId) {
                    return $query->where('selection_period_id', $periodId);
                }),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'student_id.unique' => 'Mahasiswa sudah terdaftar pada periode seleksi ini.',
        ];
    }
}
