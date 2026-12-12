import { v2 as cloudinary } from 'cloudinary';

let isConfigured = false;

function ensureCloudinaryConfig() {
  if (isConfigured) return;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Cloudinary environment variables (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are missing.'
    );
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  isConfigured = true;
}

/**
 * Uploads a full base64 data URI directly to Cloudinary without writing to local disk.
 * @param {string} base64DataUri
 * @returns {Promise<{ secureUrl: string, publicId: string }>}
 */
export async function uploadImage(base64DataUri) {
  ensureCloudinaryConfig();

  const normalizedUri = typeof base64DataUri === 'string' ? base64DataUri.trim() : '';
  if (!/^data:image\/(?:jpeg|jpg|png|webp);base64,/i.test(normalizedUri)) {
    throw new Error('Expected a valid data:image/...;base64,... image URI.');
  }

  const uploadResult = await cloudinary.uploader.upload(normalizedUri, {
    folder: 'cutmatch-ai/scans',
    resource_type: 'image',
    transformation: [
      { width: 1280, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
    ],
  });

  if (!uploadResult?.secure_url) {
    throw new Error('Cloudinary upload did not return a secure_url.');
  }

  return {
    secureUrl: uploadResult.secure_url,
    publicId: uploadResult.public_id,
  };
}

export const uploadScanImage = uploadImage;
