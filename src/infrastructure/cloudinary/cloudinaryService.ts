const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface CloudinaryUploadResponse {
  secure_url: string;
  public_id: string;
}

function isCloudinaryUploadResponse(value: unknown): value is CloudinaryUploadResponse {
  return (
    typeof value === 'object' &&
    value !== null &&
    'secure_url' in value &&
    typeof value.secure_url === 'string' &&
    value.secure_url.startsWith('https://') &&
    'public_id' in value &&
    typeof value.public_id === 'string'
  );
}

export async function uploadTradeImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('cloudinary/unsupported-image-type');
  }
  if (file.size === 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('cloudinary/image-size-limit');
  }

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME;
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET;
  if (!cloudName || !uploadPreset) {
    throw new Error('cloudinary/not-configured');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error(`cloudinary/upload-failed-${response.status}`);
  }

  const result: unknown = await response.json();
  if (!isCloudinaryUploadResponse(result)) {
    throw new Error('cloudinary/invalid-response');
  }

  return result.secure_url;
}
