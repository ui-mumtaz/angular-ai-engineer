export const MAX_SIDE = 2048;

/** The size after shrinking. A small picture stays as it is: making it bigger adds no information. */
export function fit(width: number, height: number, max = MAX_SIDE) {
  const f = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * f), height: Math.round(height * f) };
}

/**
 * Draws the picture again as a PNG. That turns a phone photo the right way up, makes it smaller,
 * and leaves hidden data behind, for example the place where a photo was taken.
 */
export async function shrink(file: Blob): Promise<Blob> {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
  try {
    const { width, height } = fit(picture.width, picture.height);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const pen = canvas.getContext('2d')!;
    pen.imageSmoothingQuality = 'high'; // the default is "low": small text became so rough that the model couldn't read the code any more
    pen.drawImage(picture, 0, 0, width, height);
    return await new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('no picture'))), 'image/png'));
  } finally { picture.close(); }
}
