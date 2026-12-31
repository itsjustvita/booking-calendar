/** The longest edge that the server keeps, see LogbookPhoto::SIZES. */
const LONGEST_EDGE = 1600;

/**
 * Turn a photo into a JPEG file that uploads quickly even with a poor connection.
 * Only the picture itself is copied. What the camera noted, above all the place, does not even leave the device.
 *
 * Fails if the browser cannot read the file.
 */
export async function shrinkPhoto(file: File): Promise<File> {
    const url = URL.createObjectURL(file);

    try {
        const image = new Image();
        image.src = url;
        await image.decode();

        const factor = Math.min(1, LONGEST_EDGE / Math.max(image.naturalWidth, image.naturalHeight));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(image.naturalWidth * factor));
        canvas.height = Math.max(1, Math.round(image.naturalHeight * factor));

        const context = canvas.getContext('2d');

        if (!context) {
            throw new Error('The browser offers no canvas.');
        }

        // JPEG has no transparency, those parts would turn black.
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        const picture = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));

        if (!picture) {
            throw new Error('The photo could not be converted.');
        }

        return new File([picture], 'foto.jpg', { type: 'image/jpeg' });
    } finally {
        URL.revokeObjectURL(url);
    }
}
