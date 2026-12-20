// A still image never leaves the tab. Reject unsupported encoders instead of
// giving the browser's PNG fallback a misleading extension.
const mime = format => 'image/' + (format === 'jpg' ? 'jpeg' : format);
export function supportsImage(format) {
  const test = document.createElement('canvas');
  test.width = test.height = 1;
  return test.toDataURL(mime(format)).startsWith('data:' + mime(format) + ';');
}
export function bytes(n) {
  return n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
}
export async function readImage(file) {
  if (
    !file.size ||
    file.size > 24 * 1024 * 1024 ||
    !['image/webp', 'image/png', 'image/jpeg'].includes(file.type)
  ) {
    throw new Error('Choose a JPEG, PNG or WebP image under 24 MB.');
  }
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    throw new Error('This device couldn’t open that image. Try a different file.');
  }
  if (bitmap.width * bitmap.height > 25e6 || Math.max(bitmap.width, bitmap.height) > 16384) {
    bitmap.close();
    throw new Error('Choose a smaller image, up to 25 megapixels.');
  }
  return bitmap;
}
export async function encodeBitmap(bitmap, format, { width = 0, quality = 0.85 } = {}) {
  const canvas = document.createElement('canvas');
  try {
    canvas.width = width > 0 ? Math.min(bitmap.width, width) : bitmap.width;
    canvas.height = Math.max(1, Math.round((bitmap.height * canvas.width) / bitmap.width));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Image processing is unavailable in this browser.');
    if (mime(format) === 'image/jpeg') {
      ctx.fillStyle = 'white';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, mime(format), quality));
    if (!blob || blob.type !== mime(format)) throw new Error('Try a different format or a smaller image.');
    return { blob, width: canvas.width, height: canvas.height };
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export async function convertImage(file, format, options) {
  const bitmap = await readImage(file);
  try {
    return await encodeBitmap(bitmap, format, options);
  } finally {
    bitmap.close();
  }
}
