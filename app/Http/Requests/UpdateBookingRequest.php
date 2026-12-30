<?php

namespace App\Http\Requests;

class UpdateBookingRequest extends StoreBookingRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()->can('update', $this->route('booking'));
    }

    /**
     * Get the validation rules that apply to the request.
     * A stay that has already begun keeps its arrival day, so only a changed one must not be in the past.
     */
    public function rules(): array
    {
        $rules = parent::rules();

        if ($this->input('start_datum') === $this->route('booking')->start_datum->toDateString()) {
            $rules['start_datum'] = 'required|date_format:Y-m-d';
        }

        return $rules;
    }
}
