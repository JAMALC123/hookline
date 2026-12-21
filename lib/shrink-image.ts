// Browser only. Shrinks a screenshot before upload (plan step 2.8).
//
// Why: the server takes images up to 4 MB (Vercel's body limit), and phone screenshots
// can be bigger. Re-drawing the picture on a canvas also:
// - strips hidden metadata (EXIF: GPS location, phone model) before it leaves the phone;
// - turns iPhone HEIC photos into JPEG, where the browser can open them (Safari can).
//
// The long edge is capped at 2,400 pixels, which keeps chat text readable on tall screenshots.
// If the result is still too big, quality steps down, then size.
const MAX_EDGE = 2400;
const TARGET_BYTES = 3 * 1024 * 1024; // leave room under the 4 MB server limit

export type Shrunk = { ok: true; file: Blob; width: number; height: number } | { ok: false };

async function decode(file: Blob): Promise<{ src: CanvasImageSource; width: number; height: number; close: () => void }> {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file);
      return { src: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close() };
    } catch {
      // fall through to <img>, which some browsers decode more formats with
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    await img.decode();
    return { src: img, width: img.naturalWidth, height: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

function toBlob(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

export async function shrinkImage(file: File): Promise<Shrunk> {
  let pic;
  try {
    pic = await decode(file);
  } catch {
    // The browser can't open it, so the server's image reader couldn't either. Ask for the text.
    return { ok: false };
  }
  try {
    let scale = Math.min(1, MAX_EDGE / Math.max(pic.width, pic.height));
    for (let attempt = 0; attempt < 4; attempt++) {
      const w = Math.max(1, Math.round(pic.width * scale));
      const h = Math.max(1, Math.round(pic.height * scale));
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return { ok: false };
      ctx.fillStyle = "#ffffff"; // transparent PNGs would turn black in JPEG
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(pic.src, 0, 0, w, h);
      for (const q of [0.88, 0.75]) {
        const blob = await toBlob(canvas, q);
        if (blob && blob.size <= TARGET_BYTES) return { ok: true, file: blob, width: w, height: h };
      }
      scale *= 0.75;
    }
    return { ok: false };
  } finally {
    pic.close();
  }
}
