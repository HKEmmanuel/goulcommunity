/**
 * Téléversement d'un fichier vers l'API.
 *
 * Deux chemins, décidés par la taille :
 *  - petit fichier → proxy BFF (`/api/uploads`), le jeton Sanctum reste côté serveur ;
 *  - fichier volumineux → envoi direct vers l'API avec un jeton court (15 min), car
 *    le proxy serverless de Vercel refuse les corps supérieurs à ~4,5 Mo.
 *
 * Un seul module pour tous les écrans (publication, logo et bannière de club,
 * couverture d'article) : le contrat `file` / `{ url }` est défini une fois.
 */

export const MAX_UPLOAD_MB = 20;
const MAX_PROXY_MB = 3.5;

const ACCEPTED_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "application/pdf",
  "video/mp4",
  "video/webm",
];

export interface UploadedFile {
  url: string;
  name: string;
  size: number;
  type: string;
}

function firstError(payload: any): string | null {
  if (payload?.errors) {
    return (Object.values(payload.errors).flat()[0] as string) ?? null;
  }

  return payload?.message ?? null;
}

async function uploadDirect(file: File): Promise<UploadedFile> {
  const tokenResponse = await fetch("/api/uploads/token", { method: "POST" });

  if (!tokenResponse.ok) {
    throw new Error("Téléversement indisponible : reconnectez-vous et réessayez.");
  }

  const { token } = await tokenResponse.json();
  const config = await fetch("/api/config").then((response) => response.json());

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch(`${config.apiBaseUrl}/uploads`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(firstError(payload) || "Téléversement refusé.");
  }

  return payload as UploadedFile;
}

export async function uploadFile(file: File): Promise<UploadedFile> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error(
      `« ${file.name} » : format non pris en charge (images, PDF, MP4 ou WebM attendus).`,
    );
  }

  if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
    throw new Error(`« ${file.name} » dépasse ${MAX_UPLOAD_MB} Mo.`);
  }

  if (file.size > MAX_PROXY_MB * 1024 * 1024) {
    return uploadDirect(file);
  }

  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/uploads", { method: "POST", body: formData });

  // 413 : le proxy a refusé la taille, l'API accepte beaucoup plus.
  if (response.status === 413) {
    return uploadDirect(file);
  }

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(firstError(payload) || "Téléversement refusé.");
  }

  return payload as UploadedFile;
}
