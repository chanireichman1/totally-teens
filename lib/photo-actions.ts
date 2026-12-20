'use server';
import { revalidatePath } from 'next/cache';
import { create } from './airtable';
import { getViewer } from './data';

export async function savePhotos(albumId: string, photos: { publicId: string; width: number; height: number; name: string }[]) {
  const v = await getViewer();
  const pos = v?.application?.fields.Position;
  if (!v || !(v.isDirector || (v.isActiveStaff && ['Media', 'Head Counselor'].includes(pos)))) throw new Error('Not allowed');
  if (!/^rec[A-Za-z0-9]{14}$/.test(albumId)) throw new Error('Choose an album');
  for (const p of photos) {
    await create('Photos', { Photo: p.name, 'Cloudinary ID': p.publicId, Width: p.width, Height: p.height, Album: [albumId], 'Uploaded By': v.staff?.fields['Full Name'] || v.email });
  }
  revalidatePath('/', 'layout');
  return { ok: photos.length };
}
