import { supabase } from "./supabase";
import { optimizeImageForUpload } from "./imageOptimizer";

export type BuilderUploadFolder =
  | "about"
  | "allies"
  | "champions"
  | "competitive"
  | "cta"
  | "events"
  | "hero"
  | "home-clips"
  | "news";

const FOLDER_IMAGE_PROFILES: Partial<Record<BuilderUploadFolder, { maxDimension: number; quality: number }>> = {
  about: { maxDimension: 720, quality: 0.84 },
  competitive: { maxDimension: 720, quality: 0.84 },
  champions: { maxDimension: 720, quality: 0.84 },
  allies: { maxDimension: 960, quality: 0.84 },
  hero: { maxDimension: 1920, quality: 0.82 },
  cta: { maxDimension: 1600, quality: 0.8 },
  events: { maxDimension: 1600, quality: 0.84 },
  news: { maxDimension: 1600, quality: 0.82 },
};

export interface UploadToR2Options {
  /** Si es true, sube el archivo original sin convertir a WebP (ej. imagen descargable de reglas). */
  skipOptimize?: boolean;
}

/**
 * Sube una imagen o video a Cloudflare R2 a través de la Supabase Edge Function `r2-upload-y`.
 * Optimiza automáticamente las imágenes (redimensionado + WebP) salvo que se indique `skipOptimize: true`.
 * Utiliza automáticamente el token JWT de la sesión activa de Supabase Auth (sin exponer llaves R2 en el navegador).
 */
export async function uploadToR2ViaEdge(
  file: File,
  folder: BuilderUploadFolder,
  options: UploadToR2Options = {}
): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Tu sesión expiró. Por favor vuelve a iniciar sesión en el Builder.");
  }

  let fileToUpload = file;
  const profile = FOLDER_IMAGE_PROFILES[folder];
  if (!options.skipOptimize && profile) {
    fileToUpload = await optimizeImageForUpload(file, profile);
  }

  const formData = new FormData();
  formData.append("file", fileToUpload);
  formData.append("folder", folder);

  const { data, error } = await supabase.functions.invoke("r2-upload-y", {
    body: formData,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
    },
  });

  if (error) {
    throw new Error(error.message || "Error al subir el archivo a Cloudflare R2.");
  }

  if (!data?.url) {
    throw new Error("La Edge Function no devolvió la URL pública del archivo.");
  }

  return data.url as string;
}
