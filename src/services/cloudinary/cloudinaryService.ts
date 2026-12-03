const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXTENSIONS = /\.(jpe?g|png|webp)$/i;

interface CloudinaryUploadResponse {
  secure_url: string;
  public_id: string;
}

function isCloudinaryUploadResponse(value: unknown, cloudName: string): value is CloudinaryUploadResponse {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('secure_url' in value) ||
    typeof value.secure_url !== 'string' ||
    !('public_id' in value) ||
    typeof value.public_id !== 'string'
  ) {
    return false;
  }

  try {
    const url = new URL(value.secure_url);
    return (
      url.protocol === 'https:' &&
      url.hostname === 'res.cloudinary.com' &&
      url.pathname.startsWith(`/${cloudName}/image/upload/`)
    );
  } catch {
    return false;
  }
}

export function validateTradeImage(file: File): void {
  if (!ALLOWED_IMAGE_EXTENSIONS.test(file.name) || (file.type && !ALLOWED_IMAGE_TYPES.has(file.type))) {
    throw new Error('cloudinary/unsupported-image-type');
  }
  if (file.size === 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
    throw new Error('cloudinary/image-size-limit');
  }
}

export function uploadTradeImage(
  file: File,
  onProgress?: (progress: number) => void,
): Promise<{ secureUrl: string; publicId: string }> {
  validateTradeImage(file);

  const cloudName = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME?.trim();
  const uploadPreset = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET?.trim();
  if (!cloudName || !/^[a-zA-Z0-9_-]+$/.test(cloudName) || !uploadPreset) {
    return Promise.reject(new Error('cloudinary/not-configured'));
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('POST', `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`);
    request.timeout = 120_000;
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        onProgress?.(Math.min(99, Math.round((event.loaded / event.total) * 100)));
      }
    });
    request.addEventListener('load', () => {
      if (request.status < 200 || request.status >= 300) {
        reject(new Error(`cloudinary/upload-failed-${request.status}`));
        return;
      }

      let responseData: unknown;
      try {
        responseData = JSON.parse(request.responseText);
      } catch {
        reject(new Error('cloudinary/invalid-response'));
        return;
      }

      if (!isCloudinaryUploadResponse(responseData, cloudName)) {
        reject(new Error('cloudinary/invalid-response'));
        return;
      }

      onProgress?.(100);
      resolve({
        secureUrl: responseData.secure_url,
        publicId: responseData.public_id,
      });
    });
    request.addEventListener('error', () => reject(new Error('cloudinary/network-error')));
    request.addEventListener('timeout', () => reject(new Error('cloudinary/timeout')));
    request.addEventListener('abort', () => reject(new Error('cloudinary/upload-cancelled')));
    request.send(formData);
  });
}
