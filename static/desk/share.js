// Draw pixels at integer module boundaries, including a four-module quiet zone.
export async function drawCode(canvas, raw) {
  let link;
  try {
    link = new URL(raw);
  } catch {}
  if (!link || !['https:', 'http:'].includes(link.protocol) || link.username || link.password) {
    throw new Error('Enter an HTTP or HTTPS address without login details.');
  }
  if (link.href.length > 1500) throw new Error('Use a shorter URL for a scannable code.');
  const { default: qrcode } = await import('./vendor/qr.js');
  const code = qrcode(0, 'M');
  code.addData(link.href);
  code.make();
  const size = code.getModuleCount();
  const n = Math.ceil(768 / (size + 8));
  canvas.width = canvas.height = (size + 8) * n;
  const pen = canvas.getContext('2d');
  pen.fillStyle = '#fff';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.fillStyle = '#07121c';
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) if (code.isDark(y, x)) pen.fillRect((x + 4) * n, (y + 4) * n, n, n);
  return canvas.toDataURL('image/png');
}
