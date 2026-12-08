// Shrinks a photo in the browser before we upload it. Phone photos are often
// 3–10 MB; we redraw them at most 1568 pixels on the longest side and save as
// JPEG, which usually gives 200–600 KB. That's plenty for Claude to recognise
// the product, and it makes uploads quick and cheaper to analyse.

const MAX_SIDE_PX = 1568;

export async function shrinkPhoto(
  file: File,
  maxSidePx = MAX_SIDE_PX,
): Promise<Blob> {
  // createImageBitmap decodes the photo. It also turns phone photos the right
  // way up. It fails for formats this browser can't read (e.g. HEIC in Chrome).
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSidePx / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  // Draw it onto an invisible canvas at the smaller size.
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas not supported");
  context.fillStyle = "#ffffff"; // a white background for transparent PNGs
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("Couldn't shrink photo")),
      "image/jpeg",
      0.85,
    );
  });
}
