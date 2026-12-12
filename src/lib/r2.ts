import { supabase } from "./supabase";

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

/**
 * Sube una imagen o video a Cloudflare R2 a través de la Supabase Edge Function `r2-upload-y`.
 * Utiliza automáticamente el token JWT de la sesión activa de Supabase Auth (sin exponer llaves R2 en el navegador).
 */
export async function uploadToR2ViaEdge(
  file: File,
  folder: BuilderUploadFolder
): Promise<string> {
  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    throw new Error("Tu sesión expiró. Por favor vuelve a iniciar sesión en el Builder.");
  }

  const formData = new FormData();
  formData.append("file", file);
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
