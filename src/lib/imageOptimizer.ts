export interface OptimizeImageOptions {
  /** Dimensión máxima (ancho o alto) en píxeles. */
  maxDimension: number;
  /** Calidad WebP (0 a 1). Por defecto 0.82. */
  quality?: number;
  /** Tamaño mínimo en bytes para intentar optimizar. Por defecto 80 KB. */
  minBytesToOptimize?: number;
}

const OPTIMIZABLE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/jfif",
]);

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

/**
 * Redimensiona y convierte imágenes pesadas (PNG/JPG/WebP) a WebP en el navegador
 * antes de subirlas a Cloudflare R2. Preserva transparencia en PNG y respeta
 * el archivo original si es GIF, PDF, video o si la versión WebP no ahorra peso.
 */
export async function optimizeImageForUpload(
  file: File,
  options: OptimizeImageOptions
): Promise<File> {
  const { maxDimension, quality = 0.82, minBytesToOptimize = 80 * 1024 } = options;

  const mime = (file.type || "").toLowerCase();
  const ext = (file.name.split(".").pop() || "").toLowerCase();

  // No tocar videos, PDFs ni GIFs animados
  if (
    ext === "gif" ||
    ext === "pdf" ||
    ext === "mp4" ||
    ext === "webm" ||
    mime === "image/gif" ||
    mime === "application/pdf" ||
    mime.startsWith("video/")
  ) {
    return file;
  }

  const isImageByExt = ["png", "jpg", "jpeg", "jfif", "webp"].includes(ext);
  if (!OPTIMIZABLE_TYPES.has(mime) && !isImageByExt) {
    return file;
  }

  // Si ya es WebP y pesa poco, no re-comprimir innecesariamente
  if ((mime === "image/webp" || ext === "webp") && file.size < minBytesToOptimize) {
    return file;
  }

  try {
    const img = await loadImageFromFile(file);
    const { naturalWidth, naturalHeight } = img;
    if (!naturalWidth || !naturalHeight) return file;

    const largestSide = Math.max(naturalWidth, naturalHeight);
    const needsResize = largestSide > maxDimension;

    // Si ya es pequeña y liviana, devolver tal cual
    if (!needsResize && file.size < minBytesToOptimize) {
      return file;
    }

    const scale = needsResize ? maxDimension / largestSide : 1;
    const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const webpBlob = await canvasToBlob(canvas, "image/webp", quality);
    if (!webpBlob) return file;

    // Solo reemplazar si realmente ahorra peso (o si se redimensionó)
    if (!needsResize && webpBlob.size >= file.size * 0.95) {
      return file;
    }

    const baseName = file.name.replace(/\.[^/.]+$/, "") || "imagen";
    return new File([webpBlob], `${baseName}.webp`, {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } catch (err) {
    console.warn("[imageOptimizer] No se pudo optimizar la imagen, subiendo original:", err);
    return file;
  }
}
