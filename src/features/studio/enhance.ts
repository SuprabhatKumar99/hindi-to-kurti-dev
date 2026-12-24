// Contrast stretch, grayscale and isolated speck removal before Tesseract deskew.
export function enhance(canvas: HTMLCanvasElement) {
  const { width: w, height: h } = canvas,
    ctx = canvas.getContext('2d')!;
  const img = ctx.getImageData(0, 0, w, h),
    data = img.data;
  const gray = new Uint8ClampedArray(w * h);
  for (let i = 0; i < gray.length; i++) {
    const j = i * 4;
    gray[i] =
      (data[j] * 0.299 + data[j + 1] * 0.587 + data[j + 2] * 0.114 - 125) *
        1.32 +
      125;
  }
  for (let i = 0; i < gray.length; i++) {
    const v =
      gray[i] < 90 &&
      gray[i - 1] > 220 &&
      gray[i + 1] > 220 &&
      gray[i - w] > 220 &&
      gray[i + w] > 220
        ? 255
        : gray[i];
    data[i * 4] = data[i * 4 + 1] = data[i * 4 + 2] = v;
  }
  ctx.putImageData(img, 0, 0);
}
