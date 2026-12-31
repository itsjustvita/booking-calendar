<?php

namespace App\Http\Requests;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;

class StoreLogbookEntryRequest extends FormRequest
{
    private const UNUSABLE_PHOTO = 'Dieses Foto lässt sich nicht verarbeiten. Bitte wählen Sie ein anderes aus.';

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Browsers send a line break as two characters, but count it as one in the text field.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->text)) {
            $this->merge(['text' => str_replace("\r\n", "\n", $this->text)]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * The browser shrinks the photos and turns them into JPEG files before it sends them.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'text' => 'nullable|string|max:2000',
            'photos' => 'required|array|max:10',
            'photos.*' => [
                'bail',
                'file',
                'mimes:jpg',
                'max:5120',
                'dimensions:max_width=4096,max_height=4096',
                function (string $attribute, UploadedFile $photo, Closure $fail): void {
                    if (@imagecreatefromjpeg($photo->getRealPath()) === false) {
                        $fail(self::UNUSABLE_PHOTO);
                    }
                },
            ],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'text.max' => 'Der Text darf höchstens 2000 Zeichen lang sein.',
            'photos.required' => 'Bitte wählen Sie mindestens ein Foto aus.',
            'photos.max' => 'Ein Eintrag kann höchstens 10 Fotos haben.',
            'photos.*.uploaded' => self::UNUSABLE_PHOTO,
            'photos.*.file' => self::UNUSABLE_PHOTO,
            'photos.*.mimes' => self::UNUSABLE_PHOTO,
            'photos.*.max' => self::UNUSABLE_PHOTO,
            'photos.*.dimensions' => self::UNUSABLE_PHOTO,
        ];
    }

    /**
     * Get what the same text and the same photos have in common when they arrive a second time.
     */
    public function checksum(): string
    {
        $photos = array_map(fn (UploadedFile $photo): string => hash_file('sha256', $photo->getRealPath()), $this->file('photos'));

        return hash('sha256', $this->text.implode($photos));
    }
}
