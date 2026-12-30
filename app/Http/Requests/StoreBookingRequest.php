<?php

namespace App\Http\Requests;

use App\Models\Booking;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

class StoreBookingRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()->can('create', Booking::class);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'titel' => 'required|string|max:255',
            'beschreibung' => 'nullable|string|max:1000',
            'start_datum' => 'required|date_format:Y-m-d|after_or_equal:today',
            'end_datum' => 'required|date_format:Y-m-d|after:start_datum',
        ];
    }

    /**
     * Get custom validation messages in German
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'titel.required' => 'Der Titel ist erforderlich.',
            'titel.string' => 'Der Titel muss ein Text sein.',
            'titel.max' => 'Der Titel darf maximal 255 Zeichen lang sein.',

            'beschreibung.string' => 'Die Beschreibung muss ein Text sein.',
            'beschreibung.max' => 'Die Beschreibung darf maximal 1000 Zeichen lang sein.',

            'start_datum.required' => 'Das Anreisedatum ist erforderlich.',
            'start_datum.date_format' => 'Das Anreisedatum muss ein gültiges Datum sein.',
            'start_datum.after_or_equal' => 'Das Anreisedatum darf nicht in der Vergangenheit liegen.',

            'end_datum.required' => 'Das Abreisedatum ist erforderlich.',
            'end_datum.date_format' => 'Das Abreisedatum muss ein gültiges Datum sein.',
            'end_datum.after' => 'Das Abreisedatum muss nach dem Anreisedatum liegen.',
        ];
    }

    /**
     * Get the checks that need valid dates.
     *
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->hasAny(['start_datum', 'end_datum'])) {
                    return;
                }

                $conflicts = Booking::query()
                    ->overlapping($this->input('start_datum'), $this->input('end_datum'))
                    ->whereKeyNot($this->route('booking')?->id)
                    ->orderBy('start_datum')
                    ->get();

                if ($conflicts->isNotEmpty()) {
                    $periods = $conflicts->map(fn (Booking $booking): string => "vom {$booking->period}");

                    $validator->errors()->add('start_datum', "Belegt {$periods->join(', ', ' und ')}.");
                }
            },
        ];
    }
}
