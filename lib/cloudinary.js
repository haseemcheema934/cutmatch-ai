import { v2 as cloudinary } from 'cloudinary';

let isConfigured = false;

function ensureCloudinaryConfig() {
  if (isConfigured) return;

  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Cloudinary environment variables (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) are required.'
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
 * Uploads a base64 data URI directly to Cloudinary without writing to local disk.
 * @param {string} base64DataUri
 * @returns {Promise<{ secureUrl: string, publicId: string }>}
 */
export async function uploadScanImage(base64DataUri) {
  ensureCloudinaryConfig();

  const uploadResult = await cloudinary.uploader.upload(base64DataUri, {
    folder: 'cutmatch-ai/scans',
    resource_type: 'image',
    transformation: [
      { width: 1280, crop: 'limit', quality: 'auto:good', fetch_format: 'auto' },
    ],
  });

  if (!uploadResult?.secure_url) {
    throw new Error('Image upload did not return a secure URL.');
  }

  return {
    secureUrl: uploadResult.secure_url,
    publicId: uploadResult.public_id,
  };
}
