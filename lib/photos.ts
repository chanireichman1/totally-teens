// Private camp photos on Cloudinary. Photos are stored as "authenticated" assets,
// so they can only be opened with a signed link that this server creates
// for people who are allowed to see them.
import 'server-only';
import { v2 as cloudinary } from 'cloudinary';

export function cloudinaryReady() {
  return !!process.env.CLOUDINARY_URL;
}

function cfg() {
  // CLOUDINARY_URL is read automatically by the SDK.
  cloudinary.config({ secure: true });
  return cloudinary.config();
}

/** Signature for a direct browser upload (used only by director / media staff). */
export function signUpload(folder: string) {
  const c = cfg();
  const timestamp = Math.round(Date.now() / 1000);
  const params = { folder, timestamp, type: 'authenticated' };
  const signature = cloudinary.utils.api_sign_request(params, c.api_secret as string);
  return { ...params, signature, apiKey: c.api_key, cloudName: c.cloud_name };
}

/** Signed URL for one photo. width: display size. */
export function photoUrl(publicId: string, width = 900) {
  cfg();
  return cloudinary.url(publicId, {
    type: 'authenticated',
    sign_url: true,
    secure: true,
    transformation: [{ width, crop: 'limit', quality: 'auto', fetch_format: 'auto' }],
  });
}

/** A staff member's picture: her uploaded photo (signed link), else an outside link, else nothing (initials show). */
export function staffPhoto(f: { 'Photo ID'?: string; 'Photo URL'?: string } | undefined, width = 320) {
  if (f?.['Photo ID'] && cloudinaryReady()) { cfg(); return cloudinary.url(f['Photo ID'], { type: 'authenticated', sign_url: true, secure: true, transformation: [{ width, height: width, crop: 'fill', gravity: 'face', quality: 'auto', fetch_format: 'auto' }] }); }
  return f?.['Photo URL'] || undefined;
}
