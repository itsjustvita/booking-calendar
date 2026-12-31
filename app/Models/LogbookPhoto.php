<?php

namespace App\Models;

use Database\Factories\LogbookPhotoFactory;
use GdImage;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class LogbookPhoto extends Model
{
    /** @use HasFactory<LogbookPhotoFactory> */
    use HasFactory;

    /**
     * The saved versions of every photo with the length of the longer edge in pixels.
     *
     * @var array<string, int>
     */
    public const SIZES = ['large' => 1600, 'small' => 640];

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'width',
        'height',
    ];

    /**
     * The contents of the files by size, until the photo is saved.
     *
     * @var array<string, string>
     */
    private array $files = [];

    protected static function booted(): void
    {
        static::created(function (LogbookPhoto $photo): void {
            foreach ($photo->files as $size => $content) {
                if (! Storage::disk('local')->put($photo->path($size), $content)) {
                    throw new RuntimeException("Das Foto {$photo->path($size)} konnte nicht gespeichert werden.");
                }
            }
        });

        static::deleted(function (LogbookPhoto $photo): void {
            Storage::disk('local')->delete(array_map($photo->path(...), array_keys(self::SIZES)));
        });
    }

    public function entry(): BelongsTo
    {
        return $this->belongsTo(LogbookEntry::class, 'logbook_entry_id');
    }

    /**
     * Make a photo from a JPEG file. Its own files are written as soon as it is saved.
     *
     * They contain nothing but the picture. What the camera noted, above all the place, stays behind.
     */
    public static function fromJpeg(string $file): self
    {
        $original = imagecreatefromjpeg($file);
        $versions = array_map(fn (int $edge): GdImage => self::shrink($original, $edge), self::SIZES);

        $photo = new self(['width' => imagesx($versions['large']), 'height' => imagesy($versions['large'])]);
        $photo->files = array_map(self::toJpeg(...), $versions);

        return $photo;
    }

    /**
     * Get the path of a version on the private disk
     */
    public function path(string $size): string
    {
        return "logbook/{$this->id}-{$size}.jpg";
    }

    /**
     * Shrink a picture until its longer edge fits. Smaller pictures stay as they are.
     */
    private static function shrink(GdImage $picture, int $edge): GdImage
    {
        [$width, $height] = [imagesx($picture), imagesy($picture)];
        $factor = $edge / max($width, $height);

        if ($factor >= 1) {
            return $picture;
        }

        $smaller = imagecreatetruecolor(max(1, (int) round($width * $factor)), max(1, (int) round($height * $factor)));
        imagecopyresampled($smaller, $picture, 0, 0, 0, 0, imagesx($smaller), imagesy($smaller), $width, $height);

        return $smaller;
    }

    private static function toJpeg(GdImage $picture): string
    {
        imageinterlace($picture, true); // Bei langsamer Verbindung ist sofort das ganze Foto zu sehen, erst grob, dann scharf.

        ob_start();
        imagejpeg($picture, quality: 82);

        return ob_get_clean();
    }
}
