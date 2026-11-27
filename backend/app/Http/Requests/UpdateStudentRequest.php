<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStudentRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:255', 'regex:/\S/'],
            'nim' => [
                'required',
                'string',
                'max:50',
                Rule::unique('students', 'nim')->ignore($this->route('student')),
                'regex:/\S/',
            ],
            'study_program' => ['required', 'string', 'max:255', 'regex:/\S/'],
        ];
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'name' => trim($this->name ?? ''),
            'nim' => trim($this->nim ?? ''),
            'study_program' => trim($this->study_program ?? ''),
        ]);
    }
}
