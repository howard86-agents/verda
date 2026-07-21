export interface MediaUploadResult {
  alt: string;
  createdAt: string;
  filename: string;
  id: string;
  mimeType: string;
  url: string;
}

interface SignedUploadResponse {
  method: "PUT";
  path: string;
  provider: string;
  publicUrl: string;
  uploadUrl: string;
}

const EXT_RE = /\.[^.]+$/;

export async function uploadMediaAsset(
  file: File,
  role: string
): Promise<MediaUploadResult> {
  const alt = file.name.replace(EXT_RE, "");
  const signRes = await fetch("/api/cms/media/sign", {
    body: JSON.stringify({ filename: file.name, mimeType: file.type }),
    headers: {
      "content-type": "application/json",
      "x-cms-role": role,
    },
    method: "POST",
  });
  if (!signRes.ok) {
    throw new Error("Could not sign media upload");
  }
  const signed = (await signRes.json()) as SignedUploadResponse;

  const uploadRes = await fetch(signed.uploadUrl, {
    body: file,
    headers: { "content-type": file.type },
    method: signed.method,
  });
  if (!uploadRes.ok) {
    throw new Error("Could not upload media asset");
  }

  const metadataRes = await fetch("/api/cms/media", {
    body: JSON.stringify({
      alt,
      filename: file.name,
      mimeType: file.type,
      path: signed.path,
      provider: signed.provider,
      url: signed.publicUrl,
    }),
    headers: {
      "content-type": "application/json",
      "x-cms-role": role,
    },
    method: "POST",
  });
  if (!metadataRes.ok) {
    throw new Error("Could not record media metadata");
  }
  return (await metadataRes.json()) as MediaUploadResult;
}
